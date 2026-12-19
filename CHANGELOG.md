# Changelog

## Unreleased

### Added

- Rail gains an **All** group directly below Favorites: it lists every model from every provider in catalog order, keeps each row's provider footer, and supports the same star toggles and `Cmd/Ctrl+1…9` jumps. Toggling a favorite inside All keeps that pane open. Defaults are unchanged (Favorites when non-empty, otherwise the current provider).
- The in-use model is now clearly marked in every list: brand-colored left rail and tinted fill, semibold model name, a brand-tinted check mark and a `当前` / `Current` pill beside the name. The brand tint survives keyboard highlight and hover, and the same treatment marks the selected reasoning-effort row.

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
