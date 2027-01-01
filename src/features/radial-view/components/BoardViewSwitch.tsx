import type { ReactNode } from 'react'
import { CircleViewIcon, TimelineIcon } from '../../../components/icons/index.ts'
import type { BoardView } from '../../../lib/devicePreference.ts'

type BoardViewSwitchProps = { value: BoardView; onChange: (view: BoardView) => void }

const OPTIONS: { view: BoardView; label: string; icon: ReactNode }[] = [
  { view: 'vertical', label: 'Timeline', icon: <TimelineIcon size={16} strokeWidth={2.6} aria-hidden="true" /> },
  { view: 'radial', label: 'Circle', icon: <CircleViewIcon size={16} strokeWidth={2.6} aria-hidden="true" /> },
]

/** Timeline | Circle switch for the day board (specs/F016): icons only, with the name as a tip (F046). */
function BoardViewSwitch({ value, onChange }: BoardViewSwitchProps) {
  return (
    <div className="ui-segmented bvs" role="group" aria-label="Board view">
      {OPTIONS.map((option) => (
        <button
          key={option.view}
          type="button"
          title={option.label}
          aria-label={option.label}
          aria-pressed={value === option.view}
          className={`ui-segmented-btn bvs-btn ${value === option.view ? 'active' : ''}`}
          onClick={() => onChange(option.view)}
        >
          {option.icon}
        </button>
      ))}
    </div>
  )
}

export default BoardViewSwitch
