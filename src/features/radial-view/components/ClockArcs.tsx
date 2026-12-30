import { useState, type CSSProperties, type PointerEvent } from 'react'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import { angleAt, angleDelta, startForTurn } from '../utils/radialGeometry.ts'
import type { RadialTask } from './RadialDayChart.tsx'
import styles from './ClockArcs.module.css'

const CLICK_DISTANCE_PX = 4

export type TaskArc<T> = { id: string; task: T; start: number; path: string; strokeWidth: number }

type DragState = {
  id: string
  pointerId: number
  startX: number
  startY: number
  lastAngle: number
  turned: number // degrees turned since the grab, summed so a drag can pass midnight
  original: number
  live: number
  moved: boolean // past the click distance
}

export type ArcDragProps<T> = {
  /** Absent = view-only: arcs are not clickable. */
  onTaskClick?: (task: T) => void
  /** Drag an arc round the clock to move the task (5-minute steps): the new start while dragging, and on release. Absent `onDrop` = arcs only click. */
  onDragMove?: (task: T, startMinutes: number) => void
  onDrop?: (task: T, startMinutes: number) => void
  onDragCancel?: () => void
  /** A drop is saving: arcs can't be dragged. */
  dragDisabled?: boolean
}

type ClockArcsProps<T> = ArcDragProps<T> & {
  arcs: TaskArc<T>[]
  /** Centre of the clock inside the SVG. */
  cx: number
  cy: number
  currentId?: string
  /** The arc whose drop would break the 3-task limit. */
  blockedId?: string
  showCompletion: boolean
}

/** The tasks as ring segments: click to open, drag round the clock to move. */
function ClockArcs<T extends RadialTask>({
  arcs,
  cx,
  cy,
  currentId,
  blockedId,
  showCompletion,
  onTaskClick,
  onDragMove,
  onDrop,
  onDragCancel,
  dragDisabled = false,
}: ClockArcsProps<T>) {
  const { palette } = usePalette()
  const [drag, setDrag] = useState<DragState | null>(null)

  const pointerAngle = (event: PointerEvent<SVGElement>) => {
    const rect = (event.currentTarget as SVGElement).ownerSVGElement?.getBoundingClientRect()
    return rect ? angleAt(rect.left + cx, rect.top + cy, event.clientX, event.clientY) : 0
  }
  const finishDrag = () => {
    if (drag?.moved) onDragCancel?.()
    setDrag(null)
  }
  const dragHandlers = (task: T, id: string, start: number) =>
    onDrop
      ? {
          onPointerDown: (event: PointerEvent<SVGElement>) => {
            if (event.button !== 0 || dragDisabled) return
            event.currentTarget.setPointerCapture(event.pointerId)
            const angle = pointerAngle(event)
            setDrag({ id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastAngle: angle, turned: 0, original: start, live: start, moved: false })
          },
          onPointerMove: (event: PointerEvent<SVGElement>) => {
            if (!drag || drag.pointerId !== event.pointerId) return
            const moved = drag.moved || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >= CLICK_DISTANCE_PX
            const angle = pointerAngle(event)
            const turned = drag.turned + angleDelta(drag.lastAngle, angle)
            if (!moved) {
              setDrag({ ...drag, lastAngle: angle, turned })
              return
            }
            const live = startForTurn(drag.original, task.durationMinutes, turned)
            setDrag({ ...drag, lastAngle: angle, turned, live, moved })
            onDragMove?.(task, live)
          },
          onPointerUp: (event: PointerEvent<SVGElement>) => {
            if (!drag || drag.pointerId !== event.pointerId) return
            setDrag(null)
            if (!drag.moved) onTaskClick?.(task)
            else onDrop(task, drag.live)
          },
          onPointerCancel: finishDrag,
          // Pointerup comes first and clears the drag, so only a capture lost mid-drag gets here.
          onLostPointerCapture: (event: PointerEvent<SVGElement>) => {
            if (drag && drag.pointerId === event.pointerId) finishDrag()
          },
        }
      : { onClick: onTaskClick ? () => onTaskClick(task) : undefined }

  // Stable DOM order: moving the dragged element in the DOM would release its pointer capture.
  return [...arcs]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((arc) => (
      <path
        key={arc.id}
        className={styles.arc}
        style={resolveTaskColor(arc.task.color, palette) as CSSProperties}
        d={arc.path}
        strokeWidth={arc.strokeWidth}
        data-radial-arc
        data-current={currentId === arc.id ? '' : undefined}
        data-done={showCompletion && arc.task.completed ? '' : undefined}
        data-clickable={onTaskClick ? '' : undefined}
        data-draggable={onDrop ? '' : undefined}
        data-dragging={drag?.id === arc.id ? '' : undefined}
        data-blocked={blockedId === arc.id ? '' : undefined}
        {...dragHandlers(arc.task, arc.id, arc.start)}
      />
    ))
}

export default ClockArcs
