# Changelog

## [0.4.0](https://github.com/DingLiPlus/dsh-t3-model-picker-enhanced/compare/v0.3.1...v0.4.0) (2026-12-29)

### 修复

* **兼容 dsh-connect-workbuddy**：底栏「会话账号」菜单恢复中文显示，不再出现 `sessionAccount.title` 这类原始键名。

### 新增

* **模型行与触发器支持插件标签**：渲染 `conversation.input.model.label` 贡献，模型行可显示汇率倍率、促销徽章（如「订阅优先」）、忙闲图标（如「空闲」）与新模型标记；未安装相关插件时按官方布局回退绘制目录徽章（触发器徽章在名字前、菜单行在名字后）。
* **「会话账号」行与「推理等级」对齐**：底栏行采用同一套几何、弱化标签与悬停底色；点击行打开面板内详情页（返回 + 标题 + 账号选项行，Esc 返回列表），不再在底栏原地展开；其他插件条目保持原生行为。

### 测试

* 随包测试扩充至 19 个用例，覆盖以上行为与缺失/异常条目的降级路径。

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
