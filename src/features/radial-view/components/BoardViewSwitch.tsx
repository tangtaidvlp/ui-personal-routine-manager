import type { ReactNode } from 'react'
import { CircleViewIcon, TimelineIcon } from '../../../components/icons/index.ts'
import type { BoardView } from '../../../lib/devicePreference.ts'

type BoardViewSwitchProps = { value: BoardView; onChange: (view: BoardView) => void }

const OPTIONS: { view: BoardView; label: string; icon: ReactNode }[] = [
  { view: 'vertical', label: 'Timeline', icon: <TimelineIcon size={16} aria-hidden="true" /> },
  { view: 'radial', label: 'Circle', icon: <CircleViewIcon size={16} aria-hidden="true" /> },
]

/** Timeline | Circle switch for the day board (specs/F016). Label hides on phones; the name stays. */
function BoardViewSwitch({ value, onChange }: BoardViewSwitchProps) {
  return (
    <div className="ui-segmented bvs" role="group" aria-label="Board view">
      {OPTIONS.map((option) => (
        <button
          key={option.view}
          type="button"
          title={option.label}
          aria-pressed={value === option.view}
          className={`ui-segmented-btn bvs-btn ${value === option.view ? 'active' : ''}`}
          onClick={() => onChange(option.view)}
        >
          {option.icon}
          <span className="bvs-label">{option.label}</span>
        </button>
      ))}
    </div>
  )
}

export default BoardViewSwitch
