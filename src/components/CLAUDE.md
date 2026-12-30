# components (generic UI)

- `ConfirmDialog` focuses Cancel on open, closes on Escape, returns focus, and takes `loadingLabel`.
- `MenuButton` (F032): a disclosure of plain buttons and links (no `role="menu"`); `label`, `content`, `placement`, `align`, `isCurrent`, `tourId`. Picking an item returns focus to the button; `[data-keep-open]` items leave it open; `data-tone="danger"` marks a red item.
- `PhoneCard` (F033): floating bottom card on a native modal `<dialog>` (`isOpen`, `onClose`, `label`); dark layer or Escape closes, focus returns.
- `ThemeControl`: see `.claude/rules/styling.md`.
