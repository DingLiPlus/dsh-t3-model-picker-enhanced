# dsh-t3-model-picker-enhanced

English · [简体中文](./README.md)

> **Unofficial enhanced fork based on [yusufameri/dsh-t3-model-picker](https://github.com/yusufameri/dsh-t3-model-picker).**
> This repository is derived from upstream `dsh-t3-model-picker@1.1.0` (MIT). It keeps the complete T3 model-picking experience and adds an always-visible reasoning effort indicator plus the host Agent Team collaboration entry. It is not an official upstream release and is not endorsed by the original author.

An enhanced T3-style model picker for the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) composer.

## What this fork adds

- **Visible reasoning effort.** The trigger remains a single button. The active effort appears as a subtle capsule beside the model name, e.g. `deepseek-flash · [High]`. Labels come from the host; no hard-coded effort levels or rank colors. Models without reasoning metadata omit it entirely; unresolved provider defaults show a muted “默认”.
- **Agent Team collaboration entry restored.** The original picker shadows the shipped model menu but did not host its child slots, hiding the host-provided Agent Team option. This fork renders registered `conversation.input.model.options` entries in the footer and opens the official `conversation.input.model.pane` detail view. The native switch, localized copy, failure reporting and disable-confirmation overlay are reused from the host. Entries are read dynamically and updates are observed; future host menu additions appear automatically.
- **Focused detail panes.** Effort and option detail pages hide the inert search field and provider rail, show a back header with model context, restore the previous provider pane and query on return, and move keyboard focus to the active effort level. Esc goes up one level before closing the picker.
- **Layout and visual refinements.** Effort values are right-aligned; the Agent Team label uses the same muted caption color as the Effort label while its state value uses the primary color. The panel grows from 346px to 392px when host options are present and uses a ResizeObserver to keep its bottom edge anchored to the trigger.
- **Defensive integration.** Each host entry and pane is wrapped in an error boundary. Slug/locale/inject fields are read from their real SlotCore locations, and T3 never re-declares child slots already owned by the shipped ModelSelect.

## Upstream features retained

Provider rail, provider-grouped search, favorites, unavailable-model badges, `Cmd/Ctrl+Shift+M` toggle, `Cmd/Ctrl+1…9` jumps, and the footer reasoning-effort selector.

## Install

This fork is distributed through GitHub and is **not published to npm**. Install from the repository, otherwise `dsh plugin add dsh-t3-model-picker` would install the upstream npm package.

```sh
dsh plugin --profile web add github:DingLiPlus/dsh-t3-model-picker-enhanced
```

On DSH Desktop, add this repository from the Plugins page or place the package in the profile's `node_modules` and enable it. Reload the window if the new picker does not appear immediately.

## Development

No build step. The plugin is plain JavaScript loaded by the DSH client module loader.

```sh
npm install
npm test
npm run check
```

`test.cjs` uses jsdom and React 18 and covers seven test groups: effort display states, footer placement, host entry injection/localization, switch success/failure/retry, dismiss and busy locking, pane navigation/focus restoration, and missing/dynamic/throwing entries.

## Compatibility

Developed and verified against DSH Desktop `0.3.0-rc.2`. The integration relies on host slots and the official `agent-team` entry shape, so future DSH upgrades may require adjustments. The upstream warning `remote.session.modelCatalog is not a function` can still appear on this host; it only affects provider-availability badge data and does not affect model switching, effort display or Agent Team.

## Attribution and license

- Based on **[yusufameri/dsh-t3-model-picker](https://github.com/yusufameri/dsh-t3-model-picker)** by yusufameri, MIT, Copyright (c) 2026 yusufameri. The original LICENSE and copyright notice are retained; enhancements are based on upstream version 1.1.0.
- Upstream itself ports T3 Code's `ProviderModelPicker` from **[pingdotgg/t3code](https://github.com/pingdotgg/t3code)** (MIT). The provider rail, search behavior, favorites model and jump shortcuts originate there.
- Enhancements in this fork were made by [Darli Ding](https://github.com/DingLiPlus).

[MIT](./LICENSE)
