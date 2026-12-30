import { useEffect, useRef, type RefObject } from 'react'
import { fingerDistance, pinchZoom } from '../utils/pinchZoom.ts'

type Options = {
  zoom: number
  setZoom: (zoom: number) => void
  /** A second finger is down: drop any press or drag the first one started. */
  onPinchStart: () => void
}

/**
 * Two fingers zoom the timeline (F034). Touch events, not pointer events: only a non-passive `touchmove`
 * can keep the browser from scrolling (and cancelling the pointers) under the second finger.
 *
 * Returns the ref holding where, from the top of the scroller, the next zoom change should stay put.
 */
export function useTimelinePinch(scrollerRef: RefObject<HTMLElement | null>, options: Options) {
  const optionsRef = useRef(options)
  optionsRef.current = options
  const anchorRef = useRef<number | null>(null)

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    let pinch: { distance: number; startZoom: number; zoom: number } | null = null

    const start = ({ touches }: TouchEvent) => {
      if (touches.length !== 2) return
      const { zoom, onPinchStart } = optionsRef.current
      pinch = { distance: fingerDistance(touches[0], touches[1]), startZoom: zoom, zoom }
      onPinchStart()
    }
    const move = (event: TouchEvent) => {
      const { touches } = event
      if (!pinch || touches.length !== 2) return
      if (event.cancelable) event.preventDefault()
      const zoom = pinchZoom(pinch.startZoom, pinch.distance, fingerDistance(touches[0], touches[1]))
      if (zoom === pinch.zoom) return
      pinch.zoom = zoom
      anchorRef.current = (touches[0].clientY + touches[1].clientY) / 2 - scroller.getBoundingClientRect().top
      optionsRef.current.setZoom(zoom)
    }
    const end = ({ touches }: TouchEvent) => {
      if (touches.length < 2) pinch = null
    }

    scroller.addEventListener('touchstart', start)
    scroller.addEventListener('touchmove', move, { passive: false })
    scroller.addEventListener('touchend', end)
    scroller.addEventListener('touchcancel', end)
    return () => {
      scroller.removeEventListener('touchstart', start)
      scroller.removeEventListener('touchmove', move)
      scroller.removeEventListener('touchend', end)
      scroller.removeEventListener('touchcancel', end)
    }
  }, [scrollerRef])

  return anchorRef
}
