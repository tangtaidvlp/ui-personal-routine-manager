import { useEffect, useRef } from 'react'
import type { UndoRedoControls } from '../types/undo.ts'
import { isTextEntry, undoShortcutFor } from '../utils/undoShortcut.ts'

/** Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z or Y, unless typing, composing or a dialog is open (research R7). */
export function useUndoShortcuts(controls: Pick<UndoRedoControls, 'undo' | 'redo'>, enabled: boolean): void {
  const controlsRef = useRef(controls)
  controlsRef.current = controls

  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      const direction = undoShortcutFor(event)
      if (!direction || event.defaultPrevented || event.isComposing) return
      if (isTextEntry(event.target) || document.querySelector('[aria-modal="true"]')) return
      event.preventDefault()
      void controlsRef.current[direction]()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled])
}
