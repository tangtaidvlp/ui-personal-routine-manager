# components (generic UI)

- `ModalDialog` (F035): the base of every dialog, a native modal `<dialog>` (focus trap, Escape, dark layer, focus back to the opener, `[data-autofocus]`, above the keyboard via `--keyboard-inset`). `keepsOpenWhileTyping`: on a phone the first tap outside a focused field only leaves the field. Sets `aria-modal` while open (undo shortcuts look for it). A dialog opened from another is a sibling in React, not a child, so events don't bubble into it.
- `FormDialog` (F035): the one dialog frame (title, X, scrolling middle, `footer`, `error` above it; `onSubmit` makes it a form; `isBusy` blocks closing). 460px centred on web, floating card on phones. Footer buttons are `.ui-btn`.
- `ConfirmDialog` is a `FormDialog` (`alertdialog`): focuses Cancel on open, Escape cancels, returns focus, takes `loadingLabel`.
- `EditDialog` (F038): the add/edit dialog of one item on `FormDialog` + `ConfirmDialog` (Delete, Cancel, Save; `deletion.onDelete` rejects on failure). Mounted only while open.
- `Switch` (F035): native checkbox with `role="switch"`; name it with a `<label>`.
- `MenuButton` (F032): a disclosure of plain buttons and links (no `role="menu"`); `label`, `content`, `placement`, `align`, `panelWidth` (`wide` / `fit`), `isCurrent`, `tourId`. Picking an item returns focus to the button; `[data-keep-open]` items leave it open; `data-tone="danger"` marks a red item.
- `PhoneCard` (F033): `ModalDialog` as a floating bottom card for phones (`isOpen`, `onClose`, `label`). `keepMounted` keeps the content while closed, `isTall` is the 60% card with a grab bar (Buddy, F036).
- `PageSection`: a section named by its `h2`, with an optional note and an action at the right; the page puts 40px between sections.
- `ThemeControl`: see `.claude/rules/styling.md`.
