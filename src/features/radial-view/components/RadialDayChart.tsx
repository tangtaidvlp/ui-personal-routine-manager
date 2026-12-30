import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import {
  MINUTES_PER_DAY,
  annulusPath,
  assignLanes,
  findNowAndNext,
  formatClockTime,
  laneBand,
  minutesToAngle,
  parseStartMinutes,
  pointAt,
} from '../utils/radialGeometry.ts'
import { formatDuration } from '../../../utils/formatDuration.ts'
import { labelEdgeX, layoutLabels, type LabelSide } from '../utils/radialLabels.ts'
import ClockArcs, { type ArcDragProps } from './ClockArcs.tsx'
import ClockFace, { ClockHand } from './ClockFace.tsx'
import ClockMiddle from './ClockMiddle.tsx'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import { categoryName } from '../../task-category/utils/categoryName.ts'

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
  /** Accessible name of the chart, e.g. "Plan". Shown in the clock centre when there is no live clock. */
  label: string
  /** Where a task is drawn (start in minutes): the live drag, a saving drop, else stored. Absent = stored. */
  positionOf?: (task: T) => { start: number; duration: number }
  /** The arc whose drop would break the 3-task limit. */
  blockedId?: string
  showCompletion?: boolean
  /** Live clock in minutes since midnight: centre time and task, now hand and the current task's label filled in its colour. Absent = setup board. */
  currentTime?: number
  /** Size of the board area the chart is centred in (measured by the parent). Height 0 = unknown. */
  width: number
  height: number
}

// Layout in CSS pixels (research R2; design resources/radial-24h-*-elegant.png). Text never shrinks; the clock does.
const PAD = 16
const OUTER_BAND = 32 // outside the track: hour ticks and numbers
const SLOT_HEIGHT = 40
const LABEL_GAP = 4
const LABEL_RING = 1.2 // labels sit on a ring of 1.2 x the clock radius (at least clear of the hour numbers)
const MIN_RADIUS = 48
const MAX_RADIUS = 240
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
  const { palette } = usePalette()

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
    const column = clamp(0.22 * width, 170, 200)
    const ringFit = Math.min(
      (width - 2 * column - 2 * PAD) / 2,
      boardHeight > 0 ? (boardHeight - 2 * PAD - SLOT_HEIGHT) / 2 : Infinity,
    )
    const ringRadiusFor = (r: number) => Math.max(LABEL_RING * r, r + OUTER_BAND)
    const ringClock = Math.min(ringFit / LABEL_RING, ringFit - OUTER_BAND, MAX_RADIUS)
    const stacked = ringClock < MIN_RING_RADIUS

    const radius = stacked ? clamp((width - 2 * PAD) / 2 - OUTER_BAND, MIN_RADIUS, MAX_RADIUS) : ringClock
    const ringRadius = ringRadiusFor(radius)
    let cx: number
    let cy: number
    let boxWidth: number
    let boxHeight: number
    let placed: { id: string; side: LabelSide; y: number }[] = []
    if (stacked) {
      boxWidth = boxHeight = 2 * (radius + OUTER_BAND)
      cx = cy = boxWidth / 2
    } else {
      boxWidth = width - 2 * PAD
      cx = boxWidth / 2
      cy = ringRadius + SLOT_HEIGHT / 2
      const top = 0
      const bottom = 2 * cy
      placed = layoutLabels(
        items.map((item) => ({ id: item.id, angle: minutesToAngle(item.start + item.duration / 2) })),
        { cy, ringRadius, slotHeight: SLOT_HEIGHT, gap: LABEL_GAP, top, bottom },
      )
      // Labels that had to spill past the ring range grow the box evenly, so the clock stays its centre.
      const minY = Math.min(top, ...placed.map((p) => p.y))
      const maxY = Math.max(bottom, ...placed.map((p) => p.y + SLOT_HEIGHT))
      const extra = Math.max(top - minY, maxY - bottom)
      cy += extra
      placed = placed.map((p) => ({ ...p, y: p.y + extra }))
      boxHeight = 2 * cy
    }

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

      let labelBox: { side: LabelSide; left: number; top: number } | null = null
      let leader: string | null = null
      if (!stacked) {
        const { side, y } = placed[index]
        const x = labelEdgeX({ cx, cy, ringRadius, side, y, slotHeight: SLOT_HEIGHT })
        labelBox = { side, left: side === 'right' ? x : x - column, top: y }
        const from = pointAt(cx, cy, band.outer, midAngle)
        const elbow = pointAt(cx, cy, radius + OUTER_BAND, midAngle)
        leader = [from, elbow, { x, y: y + SLOT_HEIGHT / 2 }].map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
      }
      return {
        ...item,
        strokeWidth,
        labelBox,
        leader,
        path,
      }
    })

    return { stacked, column, radius, cx, cy, boxWidth, boxHeight, track, discRadius, arcs }
  }, [items, width, boardHeight])

  if (!layout) return <figure className="rv-chart" aria-label={label} data-board-view="radial" />

  const live = currentTime !== undefined
  const { current, minutesLeft, next } = live ? findNowAndNext(items, currentTime) : { current: null, minutesLeft: 0, next: null }
  const { cx, cy, radius, track, discRadius } = layout
  const taskLabel = (item: (typeof layout.arcs)[number], extraClass: string, style: CSSProperties): ReactNode => {
    const done = showCompletion && Boolean(item.task.completed)
    const isNow = current?.id === item.id
    const status = isNow ? 'Now' : done ? 'Done' : null
    const end = formatClockTime(item.start + item.duration)
    const duration = formatDuration(item.duration)
    const category = categoryName(categories, item.task.categoryId)
    const speech = `${item.task.name}, ${formatClockTime(item.start)} to ${end}, ${duration}${category ? `, ${category}` : ''}${status ? `, ${status.toLowerCase()}` : ''}`
    const content = (
      <>
        <span className="rv-row-text">
          <span className="rv-name-line">
            <span className="rv-name">{item.task.name}</span>
            {/* The current task shows by its colour fill, so only Done gets a badge (screen readers still hear "now"). */}
            {status === 'Done' ? <span className="rv-badge">Done</span> : null}
          </span>
          <span className="rv-time">{`${formatClockTime(item.start)} – ${end} · ${duration}${category ? ` · ${category}` : ''}`}</span>
        </span>
      </>
    )
    return (
      <li
        key={item.id}
        className={['rv-item', extraClass, isNow ? 'is-now' : '', done ? 'is-done' : ''].filter(Boolean).join(' ')}
        style={{ ...(resolveTaskColor(item.task.color, palette) as CSSProperties), ...style }}
      >
        {onTaskClick ? (
          <button type="button" className="rv-row" aria-label={speech} title={item.task.name} onClick={() => onTaskClick(item.task)}>
            {content}
          </button>
        ) : (
          <span className="rv-row" title={item.task.name}>
            {content}
          </span>
        )}
      </li>
    )
  }

  return (
    <figure className={`rv-chart ${layout.stacked ? 'is-stacked' : 'is-ring'}`} aria-label={label} data-board-view="radial">
      <div className="rv-clock" style={{ width: layout.boxWidth, height: layout.boxHeight }}>
        <svg className="rv-svg" width={layout.boxWidth} height={layout.boxHeight} aria-hidden="true">
          <ClockFace cx={cx} cy={cy} radius={radius} track={track} discRadius={discRadius} />
          {layout.arcs.map((arc) =>
            arc.leader ? (
              <polyline
                key={arc.id}
                className="rv-leader"
                points={arc.leader}
                style={resolveTaskColor(arc.task.color, palette) as CSSProperties}
              />
            ) : null,
          )}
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

        {!layout.stacked && layout.arcs.length > 0 ? (
          <ul className="rv-labels">
            {layout.arcs.map((arc) =>
              arc.labelBox
                ? taskLabel(arc, `rv-${arc.labelBox.side}`, {
                    left: arc.labelBox.left,
                    top: arc.labelBox.top,
                    width: layout.column,
                    height: SLOT_HEIGHT,
                  })
                : null,
            )}
          </ul>
        ) : null}
      </div>

      {layout.stacked && layout.arcs.length > 0 ? (
        <ul className="rv-list">{layout.arcs.map((arc) => taskLabel(arc, 'rv-stack', {}))}</ul>
      ) : null}
    </figure>
  )
}

export default RadialDayChart
