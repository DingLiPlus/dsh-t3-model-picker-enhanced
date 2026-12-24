# dsh-t3-model-picker-enhanced

English · [简体中文](./README.md)

[![NPM](https://img.shields.io/npm/v/dsh-t3-model-picker-enhanced)](https://www.npmjs.com/package/dsh-t3-model-picker-enhanced)
[![Downloads](https://img.shields.io/npm/dm/dsh-t3-model-picker-enhanced)](https://www.npmjs.com/package/dsh-t3-model-picker-enhanced)
[![Github](https://img.shields.io/github/stars/DingLiPlus/dsh-t3-model-picker-enhanced?style=flat)](https://github.com/DingLiPlus/dsh-t3-model-picker-enhanced)
[![License](https://img.shields.io/github/license/DingLiPlus/dsh-t3-model-picker-enhanced)](LICENSE)

> **Unofficial enhanced fork based on [yusufameri/dsh-t3-model-picker](https://github.com/yusufameri/dsh-t3-model-picker).**
> This repository is derived from upstream `dsh-t3-model-picker@1.1.0` (MIT). It keeps the complete T3 model-picking experience and adds an always-visible reasoning effort indicator, the host Agent Team collaboration entry, and an All group in the rail. It is not an official upstream release and is not endorsed by the original author.

An enhanced T3-style model picker for the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) composer.

![Enhanced T3 model picker: visible reasoning effort on the trigger plus Effort and Agent Team entries in the footer](https://raw.githubusercontent.com/DingLiPlus/dsh-t3-model-picker-enhanced/main/assets/preview.png)

*Real DSH render: the trigger shows the active effort (High) and its capsule switches effort directly; the Effort value is right-aligned, and the Agent Team entry uses the same muted label style with a brand-tinted enabled pill.*

## What this fork adds

- **Visible reasoning effort, independently switchable.** The trigger splits into two hit targets: the model icon, name and chevron open the model picker; the subtle capsule beside the model name opens a compact effort menu directly, and choosing a level switches effort without opening the picker. Labels come from the host; no hard-coded effort levels or rank colors. Models without reasoning metadata omit the capsule entirely; unresolved provider defaults show a muted “默认”. The capsule menu supports arrow-key cycling, Home/End, Enter and Esc, returns focus to the capsule, and is disabled while busy or locked. The footer Effort row is unchanged.
- **Agent Team collaboration entry restored.** The original picker shadows the shipped model menu but did not host its child slots, hiding the host-provided Agent Team option. This fork renders registered `conversation.input.model.options` entries in the footer and opens the official `conversation.input.model.pane` detail view. The native switch, localized copy, failure reporting and disable-confirmation overlay are reused from the host. Entries are read dynamically and updates are observed; future host menu additions appear automatically.
- **All group in the rail.** A grid-icon All button sits directly below Favorites, above the divider, and provider buttons follow in catalog order underneath it. All lists every model from every provider in catalog order; each row keeps its provider footer, star toggle and `Cmd/Ctrl+1…9` jump. Favorite toggles made there keep the All pane open. Defaults are unchanged: Favorites opens when it has entries, otherwise the current model's provider; returning from a detail pane restores the previously active group.
- **Current model is unmistakable.** The in-use row gets a 1px brand-colored rounded border and a tinted fill, a semibold name and a brand-tinted check mark, with no text pill. The border and tint stay in place under keyboard highlight and hover instead of being washed out by the neutral hover color. The selected reasoning-effort row uses the same treatment.
- **Symmetric list gutters.** The model list uses equal left/right padding and reserves the scrollbar gutter on both edges, so row highlight backgrounds sit evenly inset whether or not a scrollbar is present.
- **Identical footer hover geometry.** The Effort row, the host-rendered Agent Team row and other row-like controls share one hover background; the Agent Team row drops the host's rounded corners and container insets and uses the same full-bleed square row, `8px 12px` padding, `8px` gap and `34px` height as the Effort row, so both hover fills occupy the same bounds.
- **Focused detail panes.** Effort and option detail pages hide the inert search field and provider rail, show a back header with model context, restore the previous provider pane and query on return, and move keyboard focus to the active effort level. Esc goes up one level before closing the picker.
- **Layout and visual refinements.** Effort values are right-aligned; the Agent Team label uses the same muted caption color as the Effort label while its state value uses the primary color. The panel grows from 346px to 392px when host options are present and uses a ResizeObserver to keep its bottom edge anchored to the trigger.
- **Defensive integration.** Each host entry and pane is wrapped in an error boundary. Slug/locale/inject fields are read from their real SlotCore locations, and T3 never re-declares child slots already owned by the shipped ModelSelect.

## Upstream features retained

Provider rail, provider-grouped search, favorites, unavailable-model badges, `Cmd/Ctrl+Shift+M` toggle, `Cmd/Ctrl+1…9` jumps, and the footer reasoning-effort selector.

## Install

From npm (recommended, current version `0.3.1`):

```sh
dsh plugin --profile web add dsh-t3-model-picker-enhanced
```

Or directly from GitHub:

```sh
dsh plugin --profile web add github:DingLiPlus/dsh-t3-model-picker-enhanced
```

This fork is published as the independent npm package [`dsh-t3-model-picker-enhanced`](https://www.npmjs.com/package/dsh-t3-model-picker-enhanced) and does not replace the upstream `dsh-t3-model-picker` package. On DSH Desktop, search/add `dsh-t3-model-picker-enhanced` from the Plugins page or place the package in the profile's `node_modules` and enable it. Reload the window if the new picker does not appear immediately.

## Development

No build step. The plugin is plain JavaScript loaded by the DSH client module loader.

```sh
npm install
npm test
npm run check
```

Releases are prepared by release-please and published with npm Trusted Publishing; see [RELEASING.md](RELEASING.md) (Chinese).

`test.cjs` uses jsdom and React 18 and covers thirteen test groups: effort display states, the capsule's independent effort menu and selection, its keyboard cycling/Escape/focus return and hand-off with the main trigger, footer placement, host entry injection/localization, switch success/failure/retry, dismiss and busy locking, pane navigation/focus restoration, missing/dynamic/throwing entries, the All group's rail placement with full-catalog ordering and cross-provider selection, the All/Favorites interplay, the current-model 1px border/tint with symmetric list gutters and matching footer-row hover geometry, and marker migration after switching, plus exported display metadata, bilingual locale files and the self-contained SVG icon.

## Compatibility

Developed and verified against DSH Desktop `0.3.0-rc.2`. The integration relies on host slots and the official `agent-team` entry shape, so future DSH upgrades may require adjustments. The upstream warning `remote.session.modelCatalog is not a function` can still appear on this host; it only affects provider-availability badge data and does not affect model switching, effort display or Agent Team.

## Attribution and license

- Based on **[yusufameri/dsh-t3-model-picker](https://github.com/yusufameri/dsh-t3-model-picker)** by yusufameri, MIT, Copyright (c) 2026 yusufameri. The original LICENSE and copyright notice are retained; enhancements are based on upstream version 1.1.0.
- Upstream itself ports T3 Code's `ProviderModelPicker` from **[pingdotgg/t3code](https://github.com/pingdotgg/t3code)** (MIT). The provider rail, search behavior, favorites model and jump shortcuts originate there.
- Enhancements in this fork were made by [Darli Ding](https://github.com/DingLiPlus).

[MIT](./LICENSE)
