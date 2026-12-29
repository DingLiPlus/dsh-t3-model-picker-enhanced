# Changelog

## [0.4.0](https://github.com/DingLiPlus/dsh-t3-model-picker-enhanced/compare/v0.3.1...v0.4.0) (2026-12-29)


### 新增

* **picker:** align session-account row with the Effort row and support host model-label slot ([8702095](https://github.com/DingLiPlus/dsh-t3-model-picker-enhanced/commit/87020952109cdcb76e3f37eb65a7d1bbd3247b91))

## 0.3.1 — 2026-12-22

### Changed

- Plugin Manager now shows the display name **DSH 模型选择器** and the Chinese description “为 DeepSeek Harness 输入框打造的 T3 风格模型选择器增强版。提供便捷的模型切换能力，显著提高多供应商多模型的情况下模型切换体验和效率。” through exported `locale/*.json` metadata; the package description and exports carry the same metadata.
- Added an original self-contained 36×36 SVG icon (`icon.svg`) showing a three-row model list with the active row highlighted and checked. The icon leaves the surrounding tile to Plugin Manager and stays readable in light and dark themes.

## 0.3.0 — 2026-12-22

### Added

- The reasoning-effort capsule on the trigger is now its own button: clicking it opens a compact effort menu above the capsule, and choosing a level switches effort without opening the model picker. The model icon, name and chevron still open the model picker, and the footer Effort row is unchanged. The capsule menu supports arrow-key cycling, Home/End, Enter and Escape, returns focus to the capsule, and is disabled while busy or locked.

## 0.2.0 — 2026-12-19

### Added

- Rail gains an **All** group directly below Favorites: it lists every model from every provider in catalog order, keeps each row's provider footer, and supports the same star toggles and `Cmd/Ctrl+1…9` jumps. Toggling a favorite inside All keeps that pane open. Defaults are unchanged (Favorites when non-empty, otherwise the current provider).
- The in-use model is now clearly marked in every list: a 1px brand-colored rounded border, a tinted fill, a semibold model name and a brand-tinted check mark (no text pill). The border and tint survive keyboard highlight and hover, and the same treatment marks the selected reasoning-effort row.
- Model list highlights sit evenly inset: list padding is symmetric and the scrollbar gutter is reserved on both edges (`scrollbar-gutter: stable both-edges`).
- Effort and host-rendered Agent Team rows now share one hover/focus background and the same full-bleed geometry: the Agent Team row drops its rounded corners and container insets and matches the Effort row's `8px 12px` padding, `8px` gap, `34px` height and zero radius.

## 0.1.1 — 2026-12-16

### Fixed

- Register the client module under the package name `dsh-t3-model-picker-enhanced` (the renamed bundle previously loaded without registering and fell back to the shipped picker).

## 0.1.0 — 2026-12-16

First public release of the enhanced fork, based on `dsh-t3-model-picker@1.1.0`. Published as the independent npm package [`dsh-t3-model-picker-enhanced@0.1.0`](https://www.npmjs.com/package/dsh-t3-model-picker-enhanced).

### Added

- Reasoning effort is shown on the single-button trigger as a lightweight capsule using host-provided level names.
- Footer renders host-registered model-menu options, restoring the native Agent Team collaboration entry and its official detail pane, switch, error handling and disable confirmation.
- Host option/pane entries are read dynamically, subscribe to slot updates and are isolated by error boundaries.
- Component test suite (`test.cjs`) covering seven behavior groups with jsdom and React 18.

### Changed

- Effort detail pane receives focus on the active level; arrow-key navigation follows focus.
- Detail panes hide the search field and provider rail; back/Esc restores the previous pane and query.
- Panel height grows from 346px to 392px when host options are present and re-anchors on resize.
- Effort value is right-aligned; Agent Team label uses the muted caption color, status value uses the primary color.

### Fixed

- Shadowing the shipped model picker no longer hides the host's Agent Team collaboration option.
- Host entries are rendered directly from `ctx.slots.entries()` without re-declaring child slots already owned by the shipped ModelSelect.

### Upstream

- 1.1.0 — baseline from [yusufameri/dsh-t3-model-picker](https://github.com/yusufameri/dsh-t3-model-picker).
