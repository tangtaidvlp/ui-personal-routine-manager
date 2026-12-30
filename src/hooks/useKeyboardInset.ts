import { useEffect } from 'react'

type Viewport = { height: number; offsetTop: number; scale: number }

/** How many px of the bottom of the page the on-screen keyboard covers. */
export function keyboardInset(layoutHeight: number, viewport: Viewport): number {
  // A pinch zoom also shrinks the visual viewport; that is not a keyboard.
  if (viewport.scale > 1.01) return 0
  return Math.max(0, Math.round(layoutHeight - viewport.height - viewport.offsetTop))
}

/** While `isActive`, keeps the CSS variable `--keyboard-inset` on the root element so fixed cards can sit above the keyboard. */
export function useKeyboardInset(isActive: boolean): void {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!isActive || !viewport) return
    const root = document.documentElement
    const update = () => root.style.setProperty('--keyboard-inset', `${keyboardInset(window.innerHeight, viewport)}px`)
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      root.style.removeProperty('--keyboard-inset')
    }
  }, [isActive])
}
