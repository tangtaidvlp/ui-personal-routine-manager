import { useMemo } from 'react'
import {
  MINUTES_PER_DAY,
  annulusPath,
  assignLanes,
  findNowAndNext,
  laneBand,
  minutesToAngle,
  parseStartMinutes,
  pointAt,
} from '../utils/radialGeometry.ts'
import { fitsRange, labelEdgeX, layoutLabels } from '../utils/radialLabels.ts'
import ClockArcs, { type ArcDragProps } from './ClockArcs.tsx'
import ClockFace, { ClockHand } from './ClockFace.tsx'
import ClockMiddle from './ClockMiddle.tsx'
import TaskLabels, { LeaderLines, type LabelBox } from './TaskLabels.tsx'
import styles from './RadialDayChart.module.css'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'

/** What the chart reads from a routine, daily or reflection task. */
export type RadialTask = {
  id?: string
  name: string
  description?: string
  startTime: string
  durationMinutes: number
  color?: string | null
  completed?: boolean | null
  categoryId?: string | null
}

type RadialDayChartProps<T extends RadialTask> = ArcDragProps<T> & {
  tasks: T[]
  /** F026: names the category shown beside a task's time. */
  categories?: TaskCategory[]
  /** Accessible name of the chart, e.g. "Plan". */
  label: string
  /** Where a task is drawn (start in minutes): the live drag, a saving drop, else stored. Absent = stored. */
  positionOf?: (task: T) => { start: number; duration: number }
  /** The arc whose drop would break the 3-task limit. */
  blockedId?: string
  showCompletion?: boolean
  /** Live clock in minutes since midnight: centre time and task, now hand and the current task solid blue. Absent = setup board. */
  currentTime?: number
  /** Size of the board area the chart is centred in (measured by the parent). Height 0 = unknown. */
  width: number
  height: number
}

// Layout in CSS pixels. Label text never shrinks; the clock does.
const PAD = 16
const OUTER_BAND = 32 // outside the track: hour ticks and numbers
const SLOT_HEIGHT = 40
const LABEL_GAP = 4
const LABEL_SPACE = 220 // kept free on each side of the label ring
const LABEL_MAX_WIDTH = 260 // a label may use a little of the chart's padding before it is cut off
const CURRENT_LABEL_HEIGHT = 48 // the solid current label is a little taller than its slot
const LIST_ROW_HEIGHT = 52 // one row and its gap in the list under the clock
const LIST_ROWS_KEPT = 2 // the clock shrinks to leave this many rows in view
const LIST_GAP = 12
const LABEL_RING = 1.2 // labels sit on a ring of 1.2 x the clock radius (at least clear of the hour numbers)
const MIN_RADIUS = 48
const MIN_LIST_RADIUS = 80 // a short screen scrolls rather than shrink the clock further
const MAX_RADIUS = 206
// Below this clock radius, labels around the ring would squeeze the clock: list the tasks under it instead.
const MIN_RING_RADIUS = 100
const DISC_RATIO = 0.62 // centre disc radius / clock radius (T004 sketch: 123 of 200)
const ARC_CORNER = 3 // corner radius of a task piece (px)
const ARC_GAP = 1.5 // empty space at each end of a task piece, so touching tasks stay apart (px)
const MIN_SWEEP = 0.01 // a task too short for its corners is a small block of 2 x ARC_CORNER

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

function RadialDayChart<T extends RadialTask>({
  tasks,
  categories,
  label,
  onTaskClick,
  positionOf,
  onDragMove,
  onDrop,
  onDragCancel,
  dragDisabled = false,
  blockedId,
  showCompletion = false,
  currentTime,
  width,
  height: boardHeight,
}: RadialDayChartProps<T>) {

  const items = useMemo(
    () =>
      tasks
        .flatMap((task) => {
          const parsed = parseStartMinutes(task.startTime)
          if (!task.id || parsed === null) return []
          const shown = positionOf?.(task) ?? { start: parsed, duration: task.durationMinutes }
          return [{ task, id: task.id, start: shown.start, duration: clamp(shown.duration, 1, MINUTES_PER_DAY) }]
        })
        .sort((a, b) => a.start - b.start),
    [tasks, positionOf],
  )

  const layout = useMemo(() => {
    if (width <= 0) return null

    // Labels on a ring: the ring radius that fits, then the clock radius under it.
    const ringFit = Math.min(
      (width - 2 * LABEL_SPACE - 2 * PAD) / 2,
      boardHeight > 0 ? (boardHeight - 2 * PAD - SLOT_HEIGHT) / 2 : Infinity,
    )
    const ringClock = Math.min(ringFit / LABEL_RING, ringFit - OUTER_BAND, MAX_RADIUS)
    const ringRadius = Math.max(LABEL_RING * ringClock, ringClock + OUTER_BAND)
    const ringHeight = 2 * ringRadius + SLOT_HEIGHT
    const placed =
      ringClock < MIN_RING_RADIUS
        ? []
        : layoutLabels(
            items.map((item) => ({ id: item.id, angle: minutesToAngle(item.start + item.duration / 2) })),
            { cy: ringHeight / 2, ringRadius, slotHeight: SLOT_HEIGHT, gap: LABEL_GAP, top: 0, bottom: ringHeight },
          )
    // Listed under the clock when the panel is too narrow, or when there are too many labels for one side.
    const stacked =
      ringClock < MIN_RING_RADIUS || !fitsRange(placed, { slotHeight: SLOT_HEIGHT, top: 0, bottom: ringHeight })

    const listHeight = items.length > 0 ? Math.min(items.length, LIST_ROWS_KEPT) * LIST_ROW_HEIGHT + LIST_GAP : 0
    const heightFit = boardHeight > 0 ? (boardHeight - 2 * PAD - listHeight) / 2 - OUTER_BAND : Infinity
    const widthFit = (width - 2 * PAD) / 2 - OUTER_BAND
    const radius = stacked ? clamp(Math.min(widthFit, Math.max(heightFit, MIN_LIST_RADIUS)), MIN_RADIUS, MAX_RADIUS) : ringClock
    const boxWidth = stacked ? 2 * (radius + OUTER_BAND) : width - 2 * PAD
    const boxHeight = stacked ? boxWidth : ringHeight
    const cx = boxWidth / 2
    const cy = boxHeight / 2

    const track = clamp(0.11 * radius, 10, 24)
    const discRadius = DISC_RATIO * radius
    const { lanes, laneCount } = assignLanes(items)
    const arcs = items.map((item, index) => {
      const band = laneBand(lanes.get(item.id) ?? 0, laneCount, radius - track, radius)
      const r = (band.inner + band.outer) / 2
      const thickness = Math.max(2, band.outer - band.inner - 2)
      const sweep = (item.duration / MINUTES_PER_DAY) * 360
      const startAngle = minutesToAngle(item.start)
      const midAngle = minutesToAngle(item.start + item.duration / 2)
      // A ring segment inset by the corner radius, stroked 2 x corner with round joins (CSS): the outline keeps
      // the task's time and lane, with corners rounded by `corner`.
      const corner = Math.min(ARC_CORNER, thickness / 2)
      const strokeWidth = 2 * corner
      const inset = ((ARC_GAP + corner) / r) * (180 / Math.PI)
      const inner = r - thickness / 2 + corner
      const outer = r + thickness / 2 - corner
      const path =
        sweep >= 360
          ? annulusPath(cx, cy, inner, outer, 0, 360)
          : sweep - 2 * inset > 0
            ? annulusPath(cx, cy, inner, outer, startAngle + inset, sweep - 2 * inset)
            : annulusPath(cx, cy, inner, outer, midAngle - MIN_SWEEP / 2, MIN_SWEEP)

      let box: LabelBox | undefined
      let leader: string | undefined
      if (!stacked) {
        const { side, y } = placed[index]
        const x = labelEdgeX({ cx, cy, ringRadius, side, y, slotHeight: SLOT_HEIGHT })
        box = { side, left: side === 'right' ? x : x - LABEL_MAX_WIDTH, top: y, width: LABEL_MAX_WIDTH, height: SLOT_HEIGHT }
        const from = pointAt(cx, cy, band.outer, midAngle)
        const elbow = pointAt(cx, cy, radius + OUTER_BAND, midAngle)
        leader = [from, elbow, { x, y: y + SLOT_HEIGHT / 2 }].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
      }
      return { ...item, strokeWidth, box, leader, path }
    })

    return { stacked, radius, cx, cy, boxWidth, boxHeight, track, discRadius, arcs }
  }, [items, width, boardHeight])

  if (!layout) return <figure className={styles.chart} aria-label={label} data-board-view="radial" />

  const live = currentTime !== undefined
  const { current, minutesLeft, next } = live ? findNowAndNext(items, currentTime) : { current: null, minutesLeft: 0, next: null }
  const { cx, cy, radius, track, discRadius, stacked } = layout
  const placement = stacked ? 'list' : 'ring'
  const labelled = layout.arcs.map((arc) =>
    arc.box && arc.id === current?.id
      ? { ...arc, box: { ...arc.box, top: arc.box.top - (CURRENT_LABEL_HEIGHT - SLOT_HEIGHT) / 2, height: CURRENT_LABEL_HEIGHT } }
      : arc,
  )
  const labels =
    labelled.length > 0 ? (
      <TaskLabels
        items={labelled}
        placement={placement}
        categories={categories}
        currentId={current?.id}
        showCompletion={showCompletion}
        onTaskClick={onTaskClick}
      />
    ) : null

  return (
    <figure className={styles.chart} aria-label={label} data-board-view="radial" data-placement={placement}>
      <div className={styles.clock} style={{ width: layout.boxWidth, height: layout.boxHeight }}>
        <svg className={styles.svg} width={layout.boxWidth} height={layout.boxHeight} aria-hidden="true">
          <ClockFace cx={cx} cy={cy} radius={radius} track={track} discRadius={discRadius} />
          <LeaderLines items={labelled} currentId={current?.id} />
          <ClockArcs
            arcs={layout.arcs}
            cx={cx}
            cy={cy}
            currentId={current?.id}
            blockedId={blockedId}
            showCompletion={showCompletion}
            onTaskClick={onTaskClick}
            onDragMove={onDragMove}
            onDrop={onDrop}
            onDragCancel={onDragCancel}
            dragDisabled={dragDisabled}
          />
          {live ? <ClockHand cx={cx} cy={cy} radius={radius} track={track} discRadius={discRadius} minutes={currentTime} /> : null}
        </svg>
        <ClockMiddle
          cx={cx}
          cy={cy}
          discRadius={discRadius}
          currentTime={currentTime}
          taskCount={items.length}
          current={current}
          minutesLeft={minutesLeft}
          next={next}
        />
        {stacked ? null : labels}
      </div>
      {stacked ? labels : null}
    </figure>
  )
}

export default RadialDayChart
