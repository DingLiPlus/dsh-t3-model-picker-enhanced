'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
const win = dom.window;
global.window = win;
global.document = win.document;
Object.defineProperty(global, 'navigator', { value: win.navigator, configurable: true });
for (const name of ['Node', 'Element', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'KeyboardEvent', 'localStorage']) global[name] = win[name];
global.IS_REACT_ACT_ENVIRONMENT = true;
win.HTMLElement.prototype.scrollIntoView = function () {};
win.ResizeObserver = undefined;

const React = require('react');
const ReactDOM = require('react-dom');
const { createRoot } = require('react-dom/client');
const act = React.act || require('react-dom/test-utils').act;

let capturedModule = null;
win.__ModuleLoader__ = { load(def) { capturedModule = def; } };
const pluginPath = require('node:path').join(__dirname, 'client.js');
vm.runInThisContext(fs.readFileSync(pluginPath, 'utf8'), { filename: pluginPath });
assert.equal(capturedModule.id, JSON.parse(fs.readFileSync(require('node:path').join(__dirname, 'package.json'), 'utf8')).name, 'module registration id must match the package name');
const pluginExports = capturedModule.factory((id) => id === 'react' ? React : id === 'react-dom' ? ReactDOM : require(id));
const h = React.createElement;

function makeGroups() {
  return [
    { id: 'deepseek', name: 'DeepSeek', models: [
      { id: 'deepseek-reasoner', name: 'DeepSeek-R1', reasoning: { defaultEffort: 'high', efforts: [{ id: 'low', name: '低' }, { id: 'medium', name: '中' }, { id: 'high', name: '高' }] } },
      { id: 'deepseek-chat', name: 'DeepSeek-V3.2', reasoning: { efforts: [{ id: 'low', name: '低' }, { id: 'high', name: '高' }] } },
      { id: 'deepseek-plain', name: 'DeepSeek-NoReason' },
    ] },
    { id: 'openai', name: 'OpenAI', models: [{ id: 'gpt-plain', name: 'GPT Plain' }] },
  ];
}

function makeSnapshot(current) {
  return { status: 'ready', groups: makeGroups(), current, error: null, failures: [] };
}

function makeSnapshotWithGroups(current, groups) {
  return { status: 'ready', groups, current, error: null, failures: [] };
}

function makeBadgedGroups() {
  return [
    { id: 'deepseek', name: 'DeepSeek', models: [
      { id: 'deepseek-chat', name: 'DeepSeek-V3.2', badge: { tone: 'info', text: { zh: '订阅优先', en: 'Subscription-first' } } },
    ] },
    { id: 'openai', name: 'OpenAI', models: [{ id: 'gpt-plain', name: 'GPT Plain' }] },
  ];
}

const mark = () => {}; // progress markers are kept as readable checkpoints but stay quiet in normal runs
const describeActive = () => { const a = document.activeElement; return a ? a.tagName + '.' + String(a.className) + ' testid=' + String(a.getAttribute('data-testid')) + ' text=' + String(a.textContent).slice(0, 24) : 'null'; };
async function settle(ms) {
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, ms === undefined ? 35 : ms)); });
}

function makeFixture(opts) {
  let snapshot = opts.state || makeSnapshot({ provider: 'deepseek', model: 'deepseek-reasoner' });
  const directoryListeners = new Set();
  const projection = { agentTeam: { enabled: false } };
  const projectionListeners = new Set();
  const selections = [];
  const behavior = { selectCalls: [], disableRequests: 0, failNext: false };
  const store = {
    getSnapshot: () => snapshot,
    subscribe(fn) { directoryListeners.add(fn); return () => directoryListeners.delete(fn); },
  };
  const directory = {
    store,
    load: () => Promise.resolve(),
    select: async (selection) => {
      selections.push(selection);
      const result = opts.selectResult ? opts.selectResult(selection) : { ok: true };
      if (result.ok) {
        snapshot = { ...snapshot, current: { provider: selection.provider, model: selection.model, ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort }) } };
        for (const fn of [...directoryListeners]) fn();
      }
      return result;
    },
  };
  const useProjection = (name) => React.useSyncExternalStore(
    (fn) => { projectionListeners.add(fn); return () => projectionListeners.delete(fn); },
    () => projection[name],
  );
  const setProjection = (name, value) => {
    projection[name] = value;
    for (const fn of [...projectionListeners]) fn();
  };

  // Mirrors the official TeamModeToggle: a host-registered entry that receives
  // standard hooks, its own locale seat and owner controls as props.
  function OptionStub(props) {
    const team = props.useProjection('agentTeam');
    return h('button', {
      type: 'button', role: 'menuitem', 'data-model-menu-pane': 'agent-team', 'data-testid': 'team-option',
      disabled: props.locked,
      onClick: () => props.openPane({ key: 'agent-team', title: props.t('command.title') }),
    },
      h('span', null, props.t('command.title')),
      h('span', null, team && team.enabled ? props.t('mode.on') : props.t('mode.off')),
      h('svg', { 'aria-hidden': true }));
  }

  // Mirrors the official RootTeamModePane: injected selectTeamMode returns a
  // promise resolving to null or a failure message; errors go to reportFailure.
  function PaneStub(props) {
    const team = props.useProjection('agentTeam');
    const enabled = team && team.enabled === true;
    const [pending, setPending] = React.useState(false);
    const toggle = () => {
      if (props.locked || pending) return;
      setPending(true);
      Promise.resolve(props.selectTeamMode(!enabled)).then((failure) => {
        if (failure !== null && failure !== undefined) props.reportFailure(props.t('mode.failed', { message: failure }));
      }, (error) => {
        props.reportFailure(props.t('mode.failed', { message: String(error && error.message || error) }));
      }).finally(() => { setPending(false); });
    };
    return h('div', { 'data-testid': 'official-pane', 'data-key': 'agent-team' },
      h('div', null,
        h('span', null, props.t('mode.label')),
        h('button', {
          type: 'button', role: 'switch', 'aria-checked': enabled, 'aria-label': props.t('mode.label'),
          'data-testid': 'team-switch', autoFocus: true, disabled: props.locked || pending,
          onClick: toggle,
        }, enabled ? '开' : '关')),
      h('p', null, props.t('mode.description')),
      h('button', { type: 'button', 'data-testid': 'pane-fail', onClick: () => props.reportFailure(props.t('mode.failed', { message: '模拟失败' })) }, '模拟失败'),
      h('button', { type: 'button', 'data-testid': 'pane-dismiss', onClick: () => props.dismiss() }, '触发 dismiss'));
  }

  const slotListeners = new Set();
  const notifySlots = () => { for (const fn of [...slotListeners]) fn(); };
  const selectTeamMode = async (enabled) => {
    behavior.selectCalls.push(enabled);
    if (behavior.failNext) { behavior.failNext = false; return '模拟失败'; }
    setProjection('agentTeam', { enabled });
    return null;
  };
  const fixture = {
    directory, directoryListeners, projections: projection, selections, behavior,
    setProjection,
    setSnapshot(next) { snapshot = next; for (const fn of [...directoryListeners]) fn(); },
    useProjection,
    optionEntries: opts.optionEntries ?? [{ component: OptionStub, options: { id: 'agent-team' }, locale: 'agent-team' }],
    paneEntries: [{ component: PaneStub, options: { key: 'agent-team' }, locale: 'agent-team', inject: (sessionId) => ({
      selectTeamMode,
      requestDisableConfirmation: () => { behavior.disableRequests += 1; },
    }) }],
    labelEntries: opts.labelEntries ?? [],
    slotListeners,
    notifySlots,
  };
  return fixture;
}

async function mount(opts) {
  opts = opts || {};
  const fixture = makeFixture(opts);
  const dictionaries = {
    'agent-team': {
      zh: { 'command.title': '智能体团队协作', 'mode.label': '开启智能体团队协作', 'mode.on': '开启', 'mode.off': '关闭', 'mode.description': '通过共享任务板协调多个智能体的分工与进度，复杂任务表现更佳，token 开销也相应更高。', 'mode.failed': '无法确认智能体团队协作设置已保存，请重试：{message}' },
      en: { 'command.title': 'Agent teamwork', 'mode.label': 'Enable agent teamwork', 'mode.on': 'On', 'mode.off': 'Off', 'mode.description': 'Coordinate work across agents.', 'mode.failed': 'Could not confirm: {message}' },
    },
  };
  const effects = [];
  let registration = null;
  const translate = (ns, key, vars) => {
    const dict = dictionaries[ns] || {};
    let value = (dict.zh || {})[key];
    if (value === undefined) value = (dict.en || {})[key];
    if (value === undefined) value = key;
    return value.replace(/\{(\w+)\}/g, (_, name) => String((vars || {})[name]));
  };
  let declaredChildren = false;
  const ctx = {
    locale: {
      register(ns, dicts) { dictionaries[ns] = { ...(dictionaries[ns] || {}), ...dicts }; return () => {}; },
      bind(ns) { return (key, vars) => translate(ns, key, vars); },
      resolveText(text) {
        if (typeof text === 'string') return text;
        if (text && typeof text === 'object') return text.zh ?? text.en ?? '';
        return '';
      },
    },
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') effects.push(dispose); },
    on() {},
    remote: { $on() {}, session: { modelCatalog: async () => ({ ok: true, value: { routableProviders: ['deepseek', 'openai'] } }) } },
    slots: {
      inject(name, factory) { const dispose = factory(); if (typeof dispose === 'function') effects.push(dispose); },
      register(options, component) {
        // Real SlotCore rejects a second declaration of already-declared children.
        if (declaredChildren && options.children) throw new Error('slot children are already declared');
        if (options.children) declaredChildren = true;
        registration = { options, component };
        return () => {};
      },
      entries(name) {
        if (name === 'conversation.input.model.options') return opts.noOptionEntry ? [] : fixture.optionEntries;
        if (name === 'conversation.input.model.pane') return fixture.paneEntries;
        if (name === 'conversation.input.model.label') return fixture.labelEntries;
        return [];
      },
      subscribe(name, listener) { fixture.slotListeners.add(listener); return () => fixture.slotListeners.delete(listener); },
    },
    modelDirectories: { directoryFor: () => fixture.directory },
    sessions: { subagentAddress: () => undefined },
  };
  // Simulate the shipped ModelSelect's own declaration existing before T3 loads.
  declaredChildren = true;
  pluginExports.apply(ctx);
  assert.ok(registration, 'plugin registered conversation.input.model');
  fixture.registration = registration;
  const face = registration.options.inject('session-test');
  const t = (key, vars) => translate('t3ModelPicker', key, vars);
  const props = {
    ...face, locked: opts.locked === true, t, useProjection: fixture.useProjection,
    useSession: (selector) => null, useSessions: () => undefined, sessionId: 'session-test',
  };
  if (opts.omitProjection) delete props.useProjection;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => { root.render(h(registration.component, props)); });
  const mounted = {
    fixture, props, container, root, t,
    q: (sel) => container.querySelector(sel),
    qa: (sel) => [...container.querySelectorAll(sel)],
    panel: () => document.body.querySelector('.t3mp-panel'),
    pq: (sel) => { const panel = document.body.querySelector('.t3mp-panel'); return panel ? panel.querySelector(sel) : null; },
    pqa: (sel) => { const panel = document.body.querySelector('.t3mp-panel'); return panel ? [...panel.querySelectorAll(sel)] : []; },
    async open() { triggerOf(mounted).click(); await settle(); },
    async close() { await act(async () => { root.unmount(); }); container.remove(); for (const fn of effects.reverse()) { try { fn(); } catch (e) {} } },
  };
  return mounted;
}

function triggerOf(m) { return m.q('.t3mp-trigger'); }
async function clickIn(el) { await act(async () => { el.click(); }); await settle(); }
function typeInto(input, value) {
  const setter = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new win.Event('input', { bubbles: true }));
}

const tests = [];
function test(name, fn) { tests.push({ name, fn }); }

// Mirrors dsh-connect-workbuddy's WorkBuddyModelLabel: occupies the label
// slot and receives the owner props the shipped renderSlot hands over.
function LabelStub(props) {
  return h('span', {
    'data-testid': 'host-label',
    'data-placement': props.placement,
    'data-selected': String(props.selected === true),
    'data-provider': String(props.provider && props.provider.id),
  }, String(props.model && props.model.name));
}

// Mirrors the workbuddy session-account entry: no `locale` field, its own
// `t` arrives through `inject`.
function OwnTStub(props) {
  return h('span', { 'data-testid': 'own-t' }, props.t('sessionAccount.title'));
}

// Mirrors WorkBuddy's AccountChoices markup: trigger + inline submenu pair.
function SessionTriggerStub(props) {
  const [expanded, setExpanded] = React.useState(false);
  return h(React.Fragment, null,
    h('button', {
      type: 'button', role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': expanded,
      className: 'dsm-workbuddy-session-trigger',
      onClick: () => setExpanded((value) => !value),
    },
      h('span', { className: 'dsm-workbuddy-session-trigger-label' }, '会话账号'),
      h('span', { className: 'dsm-workbuddy-session-trigger-value' }, '跟随全局'),
      h('svg', { className: 'dsm-workbuddy-session-chevron', 'data-expanded': String(expanded), 'aria-hidden': true })),
    expanded && h('div', { className: 'dsm-workbuddy-session-submenu', role: 'menu' },
      h('div', { className: 'dsm-workbuddy-session-status' },
        h('span', { className: 'dsm-workbuddy-session-status-label' }, '上次使用'),
        h('span', { className: 'dsm-workbuddy-session-status-value' }, '跟随全局')),
      h('div', { className: 'dsm-workbuddy-session-options' },
        h('button', {
          type: 'button', role: 'menuitemradio', 'aria-checked': true,
          className: 'dsm-workbuddy-session-option', 'data-testid': 'account-option',
        }, '跟随全局'),
        h('button', {
          type: 'button', role: 'menuitemradio', 'aria-checked': false,
          className: 'dsm-workbuddy-session-option', 'data-testid': 'account-option-auto',
        }, '自动推荐并保持'))));
}

test('trigger externally shows host-defined effort for default, explicit, fallback and absent states', async () => {
  let m = await mount({});
  try {
    const trigger = triggerOf(m);
    assert.equal(m.qa('.t3mp-trigger').length, 1);
    assert.equal(trigger.tagName, 'BUTTON');
    assert.equal(trigger.querySelectorAll('button').length, 0);
    assert.equal(m.q('.t3mp-trigger-label').textContent, 'DeepSeek-R1');
    const chip = m.q('.t3mp-trigger-effort-chip');
    assert.equal(chip.textContent, '高');
    assert.equal(chip.classList.contains('t3mp-trigger-effort-default'), false);
    const effortButton = m.q('.t3mp-trigger-effort');
    assert.equal(effortButton.tagName, 'BUTTON');
    assert.equal(effortButton.getAttribute('aria-haspopup'), 'menu');
    assert.equal(effortButton.getAttribute('aria-expanded'), 'false');
    assert.match(effortButton.getAttribute('aria-label'), /切换推理等级/);
    assert.match(effortButton.getAttribute('aria-label'), /高/);
    assert.match(trigger.getAttribute('aria-label'), /DeepSeek-R1/);
    assert.match(trigger.getAttribute('aria-label'), /高/);
    assert.match(trigger.getAttribute('title'), /DeepSeek-R1 · 高/);
    assert.equal(trigger.textContent.includes('团队'), false);
    assert.equal(trigger.textContent.includes('开启'), false);
  } finally { await m.close(); }

  m = await mount({ state: makeSnapshot({ provider: 'deepseek', model: 'deepseek-reasoner', reasoningEffort: 'medium' }) });
  try {
    assert.equal(m.q('.t3mp-trigger-effort-chip').textContent, '中');
  } finally { await m.close(); }

  m = await mount({ state: makeSnapshot({ provider: 'deepseek', model: 'deepseek-chat' }) });
  try {
    const chip = m.q('.t3mp-trigger-effort-chip');
    assert.equal(chip.textContent, '默认');
    assert.equal(chip.classList.contains('t3mp-trigger-effort-default'), true);
  } finally { await m.close(); }

  m = await mount({ state: makeSnapshot({ provider: 'deepseek', model: 'deepseek-plain' }) });
  try {
    assert.equal(m.q('.t3mp-trigger-effort'), null);
    assert.equal(m.q('.t3mp-trigger-label').textContent, 'DeepSeek-NoReason');
    await m.open();
    assert.equal(m.pq('.t3mp-effort-row'), null);
  } finally { await m.close(); }
});

test('effort capsule opens its own menu and switches effort without opening the model picker', async () => {
  const m = await mount({});
  try {
    const chipButton = m.q('.t3mp-trigger-effort');
    await clickIn(chipButton);
    assert.equal(m.panel(), null, 'model picker must stay closed');
    let menu = document.body.querySelector('.t3mp-effort-menu');
    assert.ok(menu, 'compact effort menu is portaled');
    assert.equal(menu.getAttribute('role'), 'menu');
    assert.equal(menu.getAttribute('aria-label'), '推理等级');
    assert.equal(chipButton.getAttribute('aria-expanded'), 'true');
    assert.equal(menu.style.visibility, '', 'menu is measured and visible');

    const items = [...menu.querySelectorAll('[data-t3mp-effort-item]')];
    assert.deepEqual(items.map(item => item.querySelector('.t3mp-row-name').textContent), ['低', '中', '高']);
    const selected = items.find(item => item.getAttribute('aria-checked') === 'true');
    assert.equal(selected.querySelector('.t3mp-row-name').textContent, '高');
    assert.equal(document.activeElement, selected, 'active level receives focus; actual=' + describeActive());

    await clickIn(items[0]);
    assert.deepEqual(m.fixture.selections, [{ provider: 'deepseek', model: 'deepseek-reasoner', reasoningEffort: 'low' }]);
    assert.equal(document.body.querySelector('.t3mp-effort-menu'), null);
    assert.equal(m.panel(), null);
    assert.equal(m.q('.t3mp-trigger-effort-chip').textContent, '低');
    assert.equal(m.q('.t3mp-trigger-label').textContent, 'DeepSeek-R1', 'model stays unchanged');
    await settle();
    assert.equal(document.activeElement, m.q('.t3mp-trigger-effort'), 'focus returns to the capsule; actual=' + describeActive());

    await clickIn(m.q('.t3mp-trigger-effort'));
    const current = document.body.querySelector('.t3mp-effort-menu [aria-checked="true"]');
    assert.equal(current.querySelector('.t3mp-row-name').textContent, '低');
    await clickIn(current);
    assert.equal(document.body.querySelector('.t3mp-effort-menu'), null, 'selecting the active level closes the menu');
    assert.equal(m.fixture.selections.length, 1, 'selecting the active level does not submit again');
    assert.equal(document.activeElement, m.q('.t3mp-trigger-effort'));
  } finally { await m.close(); }
});

test('effort menu supports keyboard navigation and Escape, and hands off with the main trigger', async () => {
  const m = await mount({});
  try {
    const chipButton = m.q('.t3mp-trigger-effort');
    const menu = () => document.body.querySelector('.t3mp-effort-menu');
    const activeItem = () => document.activeElement;
    await clickIn(chipButton);
    assert.equal(activeItem().querySelector('.t3mp-row-name').textContent, '高');

    await act(async () => { activeItem().dispatchEvent(new win.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); });
    await settle();
    assert.equal(activeItem().querySelector('.t3mp-row-name').textContent, '低', 'ArrowDown wraps from the last level to the first');
    await act(async () => { activeItem().dispatchEvent(new win.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); });
    await settle();
    assert.equal(activeItem().querySelector('.t3mp-row-name').textContent, '高', 'ArrowUp wraps back');

    await act(async () => { activeItem().dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    await settle();
    assert.equal(menu(), null);
    assert.equal(m.fixture.selections.length, 0);
    assert.equal(document.activeElement, m.q('.t3mp-trigger-effort'), 'Escape restores focus to the capsule');

    await clickIn(m.q('.t3mp-trigger-effort'));
    assert.ok(menu());
    await clickIn(triggerOf(m));
    assert.equal(menu(), null, 'main trigger closes the effort menu');
    assert.ok(m.panel(), 'main trigger still opens the model picker');

    await clickIn(m.q('.t3mp-trigger-effort'));
    assert.equal(m.panel(), null, 'capsule closes the model picker');
    assert.ok(menu(), 'and opens the effort menu directly');

    await act(async () => { document.body.dispatchEvent(new win.MouseEvent('mousedown', { bubbles: true })); });
    await settle();
    assert.equal(menu(), null, 'outside press closes the effort menu');
    assert.equal(m.panel(), null);
  } finally { await m.close(); }
});

test('panel footer renders the host Agent Team option below Effort without re-declaring child slots', async () => {
  const m = await mount({});
  try {
    assert.equal(m.fixture.registration.options.children, undefined, 'must not re-declare children owned by the shipped ModelSelect');
    await m.open();
    const panel = m.panel();
    assert.ok(panel);
    const effortRow = m.pq('.t3mp-effort-row');
    const options = m.pq('.t3mp-options');
    const optionButton = m.pq('[data-testid="team-option"]');
    assert.ok(effortRow && options && optionButton);
    assert.equal(optionButton.parentElement, options, 'host entry is rendered directly in T3 footer');
    assert.equal(effortRow.textContent.includes('推理等级'), true);
    assert.equal(optionButton.textContent.includes('智能体团队协作'), true);
    assert.equal(optionButton.textContent.includes('关闭'), true);
    assert.equal(options.classList.contains('t3mp-options-on'), false);
    const main = m.pq('.t3mp-main');
    const children = [...main.children];
    assert.ok(children.indexOf(options) > children.indexOf(effortRow), 'Agent Team row sits below Effort');
    assert.equal(triggerOf(m).textContent.includes('团队'), false);
  } finally { await m.close(); }
});

test('Agent Team option opens the injected host pane, switches on, reports official failures inline and recovers', async () => {
  const m = await mount({});
  try {
    await m.open();
    await clickIn(m.pq('[data-testid="team-option"]'));
    assert.equal(m.pq('.t3mp-pane-title').textContent, '智能体团队协作');
    assert.equal(m.pq('.t3mp-back').textContent.includes('返回'), true);
    assert.equal(m.pq('.t3mp-search-input'), null, 'dead search hidden in option detail');
    assert.equal(m.pq('.t3mp-rail'), null);
    assert.equal(m.pq('.t3mp-effort-row'), null);
    assert.equal(m.pq('.t3mp-options').classList.contains('t3mp-options-hidden'), true);
    assert.ok(m.pq('[data-testid="official-pane"]'));
    assert.equal(m.pq('[data-testid="official-pane"]').textContent.includes('共享任务板'), true, 'entry received its own locale namespace');
    await settle();
    assert.equal(document.activeElement === m.pq('[data-testid="team-switch"]'), true, 'official switch receives initial focus; actual=' + describeActive());

    await clickIn(m.pq('[data-testid="team-switch"]'));
    assert.deepEqual(m.fixture.behavior.selectCalls, [true], 'injected selectTeamMode is called');
    assert.equal(m.pq('[data-testid="team-switch"]').getAttribute('aria-checked'), 'true');
    assert.equal(m.pq('.t3mp-options').classList.contains('t3mp-options-on'), true);

    m.fixture.behavior.failNext = true;
    await clickIn(m.pq('[data-testid="team-switch"]'));
    assert.deepEqual(m.fixture.behavior.selectCalls, [true, false]);
    const alert = m.pq('.t3mp-option-error');
    assert.ok(alert);
    assert.equal(alert.getAttribute('role'), 'alert');
    assert.match(alert.textContent, /无法确认智能体团队协作设置已保存/);
    assert.match(alert.textContent, /模拟失败/);
    assert.equal(m.pq('[data-testid="team-switch"]').getAttribute('aria-checked'), 'true', 'failed request leaves real state unchanged');

    await clickIn(m.pq('[data-testid="team-switch"]'));
    assert.equal(m.pq('.t3mp-option-error'), null, 'retry clears stale error');
    assert.equal(m.pq('[data-testid="team-switch"]').getAttribute('aria-checked'), 'false');
    assert.deepEqual(m.fixture.behavior.selectCalls, [true, false, false]);

    await clickIn(m.pq('.t3mp-back'));
    assert.equal(m.pq('.t3mp-pane-title'), null);
    assert.ok(m.pq('.t3mp-search-input'));
    assert.equal(m.pq('.t3mp-options').classList.contains('t3mp-options-hidden'), false);
    assert.equal(m.pq('[data-testid="team-option"]').textContent.includes('关闭'), true);
    await settle();
    assert.equal(document.activeElement === m.pq('.t3mp-search-input'), true, 'focus returns to search; actual=' + describeActive());
  } finally { await m.close(); }
});

test('host dismiss() closes the picker without restoring focus; busy state reaches the host entry', async () => {
  let m = await mount({});
  try {
    await m.open();
    await clickIn(m.pq('[data-testid="team-option"]'));
    await clickIn(m.pq('[data-testid="pane-dismiss"]'));
    assert.equal(m.panel(), null);
    assert.equal(triggerOf(m).getAttribute('aria-expanded'), 'false');
    assert.equal(document.activeElement !== triggerOf(m), true, 'dismiss must not restore focus to trigger; actual=' + describeActive());
  } finally { await m.close(); }

  m = await mount({ locked: true, state: makeSnapshot({ provider: 'deepseek', model: 'deepseek-reasoner' }) });
  try {
    assert.equal(triggerOf(m).disabled, true);
    assert.equal(m.q('.t3mp-trigger-effort').disabled, true, 'locked owner also disables the effort capsule');
  } finally { await m.close(); }

  m = await mount({});
  try {
    await m.open();
    assert.equal(m.pq('[data-testid="team-option"]').disabled, false);
    await act(async () => { m.fixture.setSnapshot({ ...m.fixture.directory.store.getSnapshot(), status: 'selecting' }); });
    assert.equal(m.pq('[data-testid="team-option"]').disabled, true, 'busy picker locks host option entry');
    assert.equal(m.q('.t3mp-trigger-effort').disabled, true, 'busy selection locks the effort capsule');
  } finally { await m.close(); }
});

test('option and effort detail panes return to the provider pane and restore the search query', async () => {
  const m = await mount({});
  try {
    await m.open();
    await clickIn(m.pq('[data-t3mp-rail="openai"]'));
    const input = m.pq('.t3mp-search-input');
    await act(async () => { typeInto(input, 'deep'); });
    await settle();
    assert.equal(m.pq('.t3mp-search-input').value, 'deep');
    await clickIn(m.pq('[data-testid="team-option"]'));
    assert.equal(m.pq('.t3mp-pane-title').textContent, '智能体团队协作');
    assert.equal(m.pq('.t3mp-search-input'), null);

    const active = m.pq('[data-testid="team-switch"]');
    await act(async () => { active.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    await settle();
    assert.equal(m.pq('.t3mp-pane-title'), null);
    assert.equal(m.pq('.t3mp-search-input').value, 'deep');
    assert.equal(m.pq('.t3mp-search-input') === document.activeElement, true, 'focus returns to search; actual=' + describeActive());
    await act(async () => { typeInto(m.pq('.t3mp-search-input'), ''); });
    await settle();
    assert.equal(m.pq('[data-t3mp-rail="openai"]').classList.contains('t3mp-rail-on'), true, 'origin provider pane restored');
  } finally { await m.close(); }
});

test('effort pane is direct from the footer row, shows model context, focuses the active level, supports Esc and selection', async () => {
  const m = await mount({});
  try {
    await m.open();
    await clickIn(m.pq('.t3mp-effort-row'));
    assert.equal(m.pq('.t3mp-pane-title').textContent, '推理等级');
    assert.equal(m.pq('.t3mp-pane-context').textContent, 'DeepSeek-R1');
    assert.equal(m.pq('.t3mp-search-input'), null);
    assert.equal(m.pq('.t3mp-rail'), null);
    assert.equal(m.pq('.t3mp-effort-row'), null);
    const rows = m.pqa('.t3mp-row');
    assert.equal(rows.length, 3);
    assert.deepEqual(rows.map((row) => row.querySelector('.t3mp-row-name').textContent), ['低', '中', '高']);
    const selected = rows.find((row) => row.classList.contains('t3mp-row-selected'));
    assert.equal(selected.querySelector('.t3mp-row-name').textContent, '高');
    await settle();
    assert.equal(document.activeElement === selected, true, 'active effort level receives focus; actual=' + describeActive());
    assert.equal(selected.getAttribute('aria-checked'), 'true');

    await act(async () => { selected.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    await settle();
    assert.equal(m.pq('.t3mp-pane-title'), null);
    assert.ok(m.pq('.t3mp-search-input'));
    assert.equal(document.activeElement === m.pq('.t3mp-search-input'), true, 'focus returns to search; actual=' + describeActive());

    await clickIn(m.pq('.t3mp-effort-row'));
    const low = m.pqa('.t3mp-row').find((row) => row.querySelector('.t3mp-row-name').textContent === '低');
    await clickIn(low);
    assert.deepEqual(m.fixture.selections, [{ provider: 'deepseek', model: 'deepseek-reasoner', reasoningEffort: 'low' }]);
    assert.equal(m.panel(), null);
    assert.equal(m.q('.t3mp-trigger-effort-chip').textContent, '低');
  } finally { await m.close(); }
});

test('missing host entries degrade cleanly; dynamic registration and a throwing entry are isolated', async () => {
  let m = await mount({ noOptionEntry: true });
  try {
    assert.equal(m.fixture.registration.options.children, undefined);
    await m.open();
    assert.ok(m.pq('.t3mp-effort-row'));
    assert.equal(m.pq('.t3mp-options'), null);
    assert.equal(m.pq('.t3mp-search-input') !== null, true);
  } finally { await m.close(); }

  m = await mount({});
  try {
    function BrokenEntry() { throw new Error('simulated host entry failure'); }
    m.fixture.optionEntries = [
      { component: BrokenEntry, options: { id: 'broken-entry' }, locale: 'agent-team' },
      ...m.fixture.optionEntries,
    ];
    await act(async () => { m.fixture.notifySlots(); });
    await settle();
    assert.equal(m.panel(), null, 'subscription update alone does not open the picker');
    await m.open();
    assert.ok(m.pq('[data-testid="team-option"]'), 'healthy sibling entry survives a broken host entry');
    assert.equal(m.pq('[data-testid="official-pane"]'), null);
    assert.equal(m.q('.t3mp-trigger-effort-chip').textContent, '高', 'T3 trigger stays mounted');
  } finally { await m.close(); }
});


test('rail places the All group below Favorites and lists every model in catalog order', async () => {
  win.localStorage.clear();
  const m = await mount({});
  try {
    await m.open();
    const railOrder = m.pqa('.t3mp-rail button').map((button) => button.getAttribute('data-t3mp-rail'));
    assert.deepEqual(railOrder, ['favorites', 'all', 'deepseek', 'openai'], 'All sits directly below Favorites, before the provider divider');
    const all = m.pq('[data-t3mp-rail="all"]');
    assert.equal(all.getAttribute('aria-label'), '全部');
    assert.equal(all.getAttribute('title'), '全部');
    assert.equal(all.getAttribute('aria-pressed'), 'false');
    assert.ok(all.querySelector('svg.t3mp-rail-icon'), 'All group carries its own glyph');
    assert.equal(m.pq('[data-t3mp-rail="deepseek"]').classList.contains('t3mp-rail-on'), true, 'with no favorites the picker still opens on the current provider');

    await clickIn(all);
    assert.equal(all.getAttribute('aria-pressed'), 'true');
    assert.equal(all.classList.contains('t3mp-rail-on'), true);
    assert.equal(m.pq('.t3mp-search-input').value, '');
    assert.equal(document.activeElement === m.pq('.t3mp-search-input'), true, 'focus returns to search; actual=' + describeActive());
    const rows = m.pqa('.t3mp-row');
    assert.deepEqual(rows.map((row) => row.querySelector('.t3mp-row-name').textContent), ['DeepSeek-R1', 'DeepSeek-V3.2', 'DeepSeek-NoReason', 'GPT Plain']);
    assert.deepEqual(rows.map((row) => row.querySelector('.t3mp-row-provider').textContent), ['DeepSeek', 'DeepSeek', 'DeepSeek', 'OpenAI'], 'each row keeps its provider footer in the All list');
    assert.equal(rows.find((row) => row.classList.contains('t3mp-row-selected')).querySelector('.t3mp-row-name').textContent, 'DeepSeek-R1');
    assert.match(rows[0].querySelector('.t3mp-kbd').textContent, /^(Ctrl\+|⌘)1$/u);
    assert.match(rows[3].querySelector('.t3mp-kbd').textContent, /^(Ctrl\+|⌘)4$/u);

    await clickIn(rows[3]);
    assert.deepEqual(m.fixture.selections, [{ provider: 'openai', model: 'gpt-plain' }], 'a model from another provider is selectable from the All pane');
    assert.equal(m.panel(), null);
  } finally { await m.close(); }
});

test('All group stays available alongside Favorites and favorite toggles keep it open', async () => {
  win.localStorage.clear();
  const m = await mount({});
  try {
    await m.open();
    await clickIn(m.pq('[data-t3mp-rail="deepseek"]'));
    const star = m.pqa('.t3mp-row')[0].querySelector('.t3mp-star');
    await clickIn(star);
    assert.equal(star.getAttribute('aria-pressed'), 'true');

    await clickIn(triggerOf(m));
    assert.equal(m.panel(), null);
    await m.open();
    assert.equal(m.pq('[data-t3mp-rail="favorites"]').classList.contains('t3mp-rail-on'), true, 'favorites is the default pane once favorites exist');
    assert.deepEqual(m.pqa('.t3mp-row').map((row) => row.querySelector('.t3mp-row-name').textContent), ['DeepSeek-R1']);

    await clickIn(m.pq('[data-t3mp-rail="all"]'));
    let rows = m.pqa('.t3mp-row');
    assert.equal(rows.length, 4, 'All lists every model, not only favorites');
    const secondStar = rows[1].querySelector('.t3mp-star');
    assert.equal(secondStar.getAttribute('aria-pressed'), 'false');
    await clickIn(secondStar);
    assert.equal(secondStar.getAttribute('aria-pressed'), 'true');
    assert.equal(m.pq('[data-t3mp-rail="all"]').getAttribute('aria-pressed'), 'true', 'toggling a favorite does not leave the All pane');
    rows = m.pqa('.t3mp-row');
    assert.deepEqual(rows.map((row) => row.querySelector('.t3mp-row-name').textContent), ['DeepSeek-R1', 'DeepSeek-V3.2', 'DeepSeek-NoReason', 'GPT Plain']);

    await clickIn(m.pq('[data-t3mp-rail="favorites"]'));
    assert.deepEqual(m.pqa('.t3mp-row').map((row) => row.querySelector('.t3mp-row-name').textContent), ['DeepSeek-R1', 'DeepSeek-V3.2']);
  } finally { win.localStorage.clear(); await m.close(); }
});

test('current model gets a 1px brand border and tint, without bars or a text pill', async () => {
  win.localStorage.clear();
  const m = await mount({});
  try {
    await m.open();
    let rows = m.pqa('.t3mp-row');
    const marked = rows.filter((row) => row.classList.contains('t3mp-row-selected'));
    assert.equal(marked.length, 1);
    const currentRow = marked[0];
    assert.equal(currentRow.getAttribute('aria-checked'), 'true');
    assert.equal(currentRow.querySelector('.t3mp-row-name').textContent, 'DeepSeek-R1');
    assert.equal(currentRow.querySelector('.t3mp-row-title').textContent, 'DeepSeek-R1', 'no Current pill or other extra text beside the model name');
    assert.equal(document.querySelector('.t3mp-current-badge'), null);
    assert.equal(rows[1].getAttribute('aria-checked'), 'false');

    const css = document.querySelector('style[data-t3-model-picker]').textContent;
    assert.match(css, /\.t3mp-row-selected\s*\{[^}]*box-shadow:\s*inset 0 0 0 1px var\(--dsw-alias-brand-primary\)/);
    assert.equal(css.includes('inset 3px 0 0'), false, 'the 3px side bars are gone');
    assert.equal(css.includes('inset -3px 0 0'), false);
    assert.match(css, /\.t3mp-row-selected\.t3mp-row-active,\s*\.t3mp-row-selected:hover\s*\{[^}]*var\(--dsw-alias-brand-primary\) 15%/);
    assert.match(css, /\.t3mp-row-selected \.t3mp-row-name\s*\{\s*font-weight:\s*600;?\s*\}/);
    assert.match(css, /\.t3mp-row-selected \.t3mp-check\s*\{\s*color:\s*var\(--dsw-alias-brand-primary\);?\s*\}/);
    assert.equal(css.includes('t3mp-current-badge'), false, 'the Current pill style is gone');
    assert.equal(css.includes('badge.current'), false);

    // Symmetric gutters: equal list padding and a scrollbar gutter on both edges.
    assert.match(css, /\.t3mp-list\s*\{[^}]*padding:\s*6px 3px;[^}]*scrollbar-gutter:\s*stable both-edges;/);
    // One shared hover fill feeds the Effort row and the host-rendered Agent Team row.
    assert.match(css, /--t3mp-hover-bg:\s*color-mix\(in srgb, var\(--dsw-specific-menu\) 88%, var\(--dsw-alias-label-primary\)\)/);
    assert.match(css, /\.t3mp-effort-row:hover:not\(:disabled\),\s*\.t3mp-effort-row:focus-visible\s*\{\s*background:\s*var\(--t3mp-hover-bg\);?\s*\}/);
    assert.match(css, /\.t3mp-options \[data-model-menu-pane="agent-team"\]:hover:not\(:disabled\),\s*\.t3mp-options \[data-model-menu-pane="agent-team"\]:focus-visible\s*\{[^}]*background:\s*var\(--t3mp-hover-bg\)/);
    // Agent Team row is full-bleed like Effort: no container padding, no radius, same row padding/gap.
    assert.match(css, /\.t3mp-options\s*\{[^}]*padding:\s*0;[^}]*\}/);
    assert.match(css, /\.t3mp-options \[data-model-menu-pane="agent-team"\]\s*\{[^}]*height:\s*34px;[^}]*padding:\s*8px 12px;[^}]*gap:\s*8px;[^}]*border-radius:\s*0;/);
    assert.match(css, /\.t3mp-effort-row\s*\{[^}]*min-height:\s*34px;/);
    assert.equal(css.includes('padding: 3px 4px 4px'), false, 'the insets around the Agent Team row are gone');

    // The selected Effort row follows the same marker rule and carries no pill either.
    await clickIn(m.pq('.t3mp-effort-row'));
    const selectedEffort = m.pqa('.t3mp-row').find((row) => row.classList.contains('t3mp-row-selected'));
    assert.equal(selectedEffort.querySelector('.t3mp-row-title').textContent, '高');
    assert.equal(document.querySelector('.t3mp-current-badge'), null);
    await clickIn(m.pq('.t3mp-back'));

    await clickIn(m.pq('[data-t3mp-rail="openai"]'));
    rows = m.pqa('.t3mp-row');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].classList.contains('t3mp-row-selected'), false, 'a pane without the in-use model shows no selected row');
    await clickIn(rows[0]);
    assert.deepEqual(m.fixture.selections, [{ provider: 'openai', model: 'gpt-plain' }]);

    await m.open();
    rows = m.pqa('.t3mp-row');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].querySelector('.t3mp-row-name').textContent, 'GPT Plain');
    assert.equal(rows[0].querySelector('.t3mp-row-title').textContent, 'GPT Plain');
    assert.equal(rows[0].classList.contains('t3mp-row-selected'), true, 'the marker follows the newly selected model');
    assert.equal(rows[0].getAttribute('aria-checked'), 'true');
  } finally { win.localStorage.clear(); await m.close(); }
});

test('plugin metadata exports the localized display name, description and a self-contained icon', async () => {
  const path = require('node:path');
  const pkgDir = __dirname;
  const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
  const expectedTitle = 'DSH 模型选择器';
  const expectedDescription = '为 DeepSeek Harness 输入框打造的 T3 风格模型选择器增强版。提供便捷的模型切换能力，显著提高多供应商多模型的情况下模型切换体验和效率。';
  assert.equal(pkg.description, expectedDescription);
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');
  assert.equal(pkg.exports['./icon'], './icon.svg');
  assert.equal(pkg.icon, 'icon.svg', 'top-level icon is read directly from the manifest');
  assert.equal(pkg.files.includes('locale/*.json'), true, 'locale resources are packed');
  assert.equal(pkg.files.includes('icon.svg'), true, 'icon is packed');
  for (const locale of ['zh', 'en']) {
    const meta = JSON.parse(fs.readFileSync(path.join(pkgDir, 'locale', locale + '.json'), 'utf8'));
    assert.deepEqual(Object.keys(meta), ['meta']);
    assert.equal(meta.meta.title, expectedTitle, locale + ' title');
    assert.equal(meta.meta.description, expectedDescription, locale + ' description');
  }
  const iconPath = path.join(pkgDir, 'icon.svg');
  const icon = fs.readFileSync(iconPath, 'utf8');
  assert.ok(fs.statSync(iconPath).size <= 256 * 1024, 'icon stays under the host size limit');
  const svg = new JSDOM(icon, { contentType: 'image/svg+xml' }).window.document.documentElement;
  assert.equal(svg.tagName, 'svg');
  assert.equal(svg.getAttribute('width'), '36');
  assert.equal(svg.getAttribute('height'), '36');
  assert.equal(svg.getAttribute('viewBox'), '0 0 36 36');
  assert.equal(/<(script|style|image|foreignObject|text)\b/i.test(icon), false, 'icon is self-contained vector geometry');
  assert.equal(/\son[a-z]+\s*=/i.test(icon), false, 'icon carries no event handlers');
  assert.equal(/<rect[^>]*width="36"[^>]*height="36"/.test(icon), false, 'icon leaves the surrounding tile to Plugin Manager');
  const ids = [...icon.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, 1);
  assert.equal(new Set(ids).size, ids.length, 'SVG ids are unique');
});


test('host option entries keep their injected own-namespace t instead of rendering raw keys', async () => {
  const m = await mount({ optionEntries: [
    { component: OwnTStub, options: { id: 'workbuddy-session-account' }, inject: () => ({ t: (key) => (key === 'sessionAccount.title' ? '会话账号' : key) }) },
  ] });
  try {
    await m.open();
    const node = m.pq('[data-testid="own-t"]');
    assert.ok(node, 'host entry with its own t is rendered');
    assert.equal(node.textContent, '会话账号', 'injected t wins over the picker namespace');
  } finally { await m.close(); }
});

test('model rows, trigger and pane context render the conversation.input.model.label contribution', async () => {
  let m = await mount({ labelEntries: [{ component: LabelStub, options: { priority: -105 } }] });
  try {
    const triggerLabel = m.q('[data-testid="host-label"][data-placement="trigger"]');
    assert.ok(triggerLabel);
    assert.equal(triggerLabel.textContent, 'DeepSeek-R1');
    assert.equal(triggerLabel.getAttribute('data-selected'), 'true');
    await m.open();
    await clickIn(m.pq('[data-t3mp-rail="deepseek"]'));
    const labels = m.pqa('[data-testid="host-label"][data-placement="option"]');
    assert.equal(labels.length, 3);
    assert.equal(labels[0].getAttribute('data-provider'), 'deepseek');
    await clickIn(m.pq('.t3mp-effort-row'));
    const context = m.pq('[data-testid="host-label"][data-placement="menu"]');
    assert.ok(context, 'effort pane context renders the label contribution');
    assert.equal(context.textContent, 'DeepSeek-R1');
  } finally { await m.close(); }

  m = await mount({ labelEntries: [{ component: LabelStub, options: { key: 'openai', priority: -105 } }] });
  try {
    await m.open();
    await clickIn(m.pq('[data-t3mp-rail="deepseek"]'));
    assert.equal(m.pqa('[data-testid="host-label"]').length, 0, 'keyed entry stays off other providers');
    await clickIn(m.pq('[data-t3mp-rail="openai"]'));
    const labels = m.pqa('[data-testid="host-label"][data-placement="option"]');
    assert.equal(labels.length, 1);
    assert.equal(labels[0].textContent, 'GPT Plain');
  } finally { await m.close(); }
});

test('label fallback draws the catalog badge (订阅优先) like the shipped ModelSelect', async () => {
  const m = await mount({ state: makeSnapshotWithGroups({ provider: 'deepseek', model: 'deepseek-chat' }, makeBadgedGroups()) });
  try {
    const triggerLabel = m.q('.t3mp-trigger-label');
    assert.equal(triggerLabel.textContent.includes('订阅优先'), true);
    const badged = triggerLabel.querySelector('.t3mp-badged-name');
    assert.ok(badged, 'trigger keeps the badged-name wrapper');
    assert.equal(badged.firstElementChild.classList.contains('t3mp-model-badge'), true, 'badge precedes the name on the trigger');
    assert.equal(badged.firstElementChild.classList.contains('t3mp-model-badge-info'), true);
    await m.open();
    await clickIn(m.pq('[data-t3mp-rail="deepseek"]'));
    const rowName = m.pq('.t3mp-row-name');
    assert.equal(rowName.textContent.includes('订阅优先'), true);
    const rowBadge = rowName.querySelector('.t3mp-model-badge');
    assert.ok(rowBadge, 'badge follows the name in menu rows');
    assert.equal(rowBadge.parentElement.lastElementChild, rowBadge);
  } finally { await m.close(); }
});

test('missing or broken label entries degrade to the plain name without unmounting', async () => {
  let m = await mount({ labelEntries: [{ options: { priority: -105 }, component: undefined }] });
  try {
    assert.equal(m.q('.t3mp-trigger-label').textContent, 'DeepSeek-R1');
    await m.open();
    await clickIn(m.pq('[data-t3mp-rail="openai"]'));
    assert.equal(m.pq('.t3mp-row-name').textContent, 'GPT Plain');
  } finally { await m.close(); }

  m = await mount({ labelEntries: [{ options: { priority: -105 }, component: function BrokenLabel() { throw new Error('simulated label failure'); } }] });
  try {
    assert.equal(m.q('.t3mp-trigger-label').textContent, 'DeepSeek-R1', 'error boundary falls back to the plain name');
    await m.open();
    await clickIn(m.pq('[data-t3mp-rail="openai"]'));
    assert.equal(m.pq('.t3mp-row-name').textContent, 'GPT Plain');
    assert.equal(triggerOf(m).textContent.includes('DeepSeek-R1'), true, 'picker stays mounted');
  } finally { await m.close(); }
});

test('session-account row opens the Effort-style detail pane and Esc returns to the list', async () => {
  let m = await mount({ optionEntries: [{ component: SessionTriggerStub, options: { id: 'workbuddy-session-account' } }] });
  try {
    await m.open();
    const trigger = m.pq('.dsm-workbuddy-session-trigger');
    assert.ok(trigger, 'session-account row renders in the footer');
    await clickIn(trigger);
    assert.equal(m.pq('.t3mp-pane-title').textContent, '会话账号', 'row click opens the detail pane with the row label');
    assert.equal(m.pq('[data-testid="account-option"]') !== null, true, 'auto-expanded submenu shows the option rows');
    assert.equal(m.pq('.t3mp-options').classList.contains('t3mp-options-hidden'), true, 'footer rows hide in detail mode');
    assert.equal(m.pq('.t3mp-search-input'), null, 'detail pane hides the search field');
    await act(async () => { m.pq('[data-testid="account-option"]').dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    await settle();
    assert.equal(m.pq('.t3mp-pane-title'), null, 'Esc returns to the list');
    assert.equal(m.pq('.dsm-workbuddy-session-submenu'), null, 'footer instance never expanded in place');
    assert.equal(m.pq('.t3mp-search-input') !== null, true);
  } finally { await m.close(); }

  m = await mount({ optionEntries: [{ component: SessionTriggerStub, options: { id: 'unknown-entry' } }] });
  try {
    await m.open();
    await clickIn(m.pq('.dsm-workbuddy-session-trigger'));
    assert.equal(m.pq('.t3mp-pane-title'), null, 'unknown entry ids keep native behavior');
    assert.ok(m.pq('.dsm-workbuddy-session-submenu'), 'native inline expansion still works');
  } finally { await m.close(); }
});

test('session-account alignment ships the Effort-row and inline-pane styles', async () => {
  const m = await mount({});
  try {
    const css = document.querySelector('style[data-t3-model-picker]')?.textContent ?? '';
    assert.equal(css.includes('.t3mp-options .dsm-workbuddy-session-trigger'), true, 'footer row geometry rules exist');
    assert.equal(css.includes('height: 34px'), true, 'footer row matches the Effort row height');
    assert.equal(css.includes('.t3mp-option-inline .dsm-workbuddy-session-trigger { display: none'), true, 'pane hides the trigger');
    assert.equal(css.includes('.t3mp-option-inline .dsm-workbuddy-session-option:hover:not(:disabled) { background: var(--t3mp-hover-bg)'), true, 'pane rows share the Effort hover fill');
  } finally { await m.close(); }
});

(async () => {
  const write = (fd, text) => fs.writeSync(fd, text + '\n');
  const realError = console.error;
  const only = process.env.PICKER_TEST;
  const selected = only === undefined ? tests : tests.filter((entry, index) => String(index) === only || entry.name.includes(only));
  let failed = 0;
  for (const entry of selected) {
    write(1, 'START ' + entry.name);
    try {
      console.error = () => {};
      await entry.fn();
      console.error = realError;
      write(1, 'PASS  ' + entry.name);
    } catch (error) {
      console.error = realError;
      failed += 1;
      write(2, 'FAIL  ' + entry.name);
      write(2, error && error.stack ? error.stack : String(error));
    }
  }
  write(1, 'RESULT ' + (selected.length - failed) + '/' + selected.length + ' passed');
  process.exit(failed === 0 ? 0 : 1);
})();
