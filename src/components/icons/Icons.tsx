import Icon, { type IconProps } from './Icon'

/* Milos icon set, exported from the "Milos – Personal Routine Manager" Figma file.
   All icons use a 24×24 grid and currentColor. */

/** Send message (chat composer). */
export function SendIcon(props: IconProps) {
  return (
    <Icon variant="fill" {...props}>
      <path d="M4 4.5l17 7.5-17 7.5L6.5 12z" />
    </Icon>
  )
}

/** Thumbs-up: the composer's button and the large one sent. */
export function ThumbIcon(props: IconProps) {
  return (
    <Icon variant="fill" stroke="currentColor" strokeLinejoin="round" {...props}>
      <path d="M7.5 11l3.7-7a2.2 2.2 0 0 1 2.3 2.5l-.6 3.5h4.6a2 2 0 0 1 2 2.4l-1.1 5.9a2 2 0 0 1-2 1.7H7.5zM7.5 11H4.5v9h3" />
    </Icon>
  )
}

/** Adds a smile to the message. */
export function SmileIcon(props: IconProps) {
  return (
    <Icon strokeWidth={1.9} {...props}>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM8.5 14.2q3.5 3 7 0M9 9.5v.5M15 9.5v.5" />
    </Icon>
  )
}

/** Close the Buddy card (phone). */
export function ChevronDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 9.5l6 6 6-6" />
    </Icon>
  )
}

/** Previous day / back. */
export function ChevronLeftIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M15 18l-6-6 6-6" />
    </Icon>
  )
}

/** Next day / forward. */
export function ChevronRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 18l6-6-6-6" />
    </Icon>
  )
}

/** Add a task, zoom in. */
export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  )
}

/** Write. */
export function PencilIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 20l1.2-4.7L16.1 4.4a1.7 1.7 0 0 1 2.4 0l1.1 1.1a1.7 1.7 0 0 1 0 2.4L8.7 18.8zM13.8 6.7l3.5 3.5" />
    </Icon>
  )
}

/** Zoom out. */
export function MinusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 12h14" />
    </Icon>
  )
}

/** Task done checkmark. The design uses strokeWidth={3} at 12px inside the task checkbox. */
export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </Icon>
  )
}

/** Intro slide 1: "What is Milos?". */
export function CalendarIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4" />
    </Icon>
  )
}

/** Intro slide 2: "How a day works" (each day repeats the routine). */
export function RepeatIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1" />
    </Icon>
  )
}

/** Intro slide 3: "See how you really spend your time". */
export function BarChartIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 20v-6M12 20V5M19 20v-9" />
    </Icon>
  )
}

/** Personal Target page (F013): goals. */
export function SlidersIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4" />
    </Icon>
  )
}

/** Open the sidebar on narrow screens (burger). */
export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Icon>
  )
}

/** Hide / show the sidebar on wide screens. */
export function PanelLeftIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </Icon>
  )
}

/** Right panel (Buddy chat hide / show). */
export function PanelRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M15 4v16" />
    </Icon>
  )
}

/** Close (mobile sidebar). */
export function XIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M18 6L6 18M6 6l12 12" />
    </Icon>
  )
}

/** Light theme on (theme toggle, shown while dark). */
export function SunIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </Icon>
  )
}

/** Follow the device's light/dark setting (theme control "System", F006). */
export function MonitorIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </Icon>
  )
}

/** Dark theme on (theme toggle, shown while light). */
export function MoonIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </Icon>
  )
}

/** Undo (board toolbar). */
export function UndoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </Icon>
  )
}

/** Redo (board toolbar). */
export function RedoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M15 14l5-5-5-5" />
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
    </Icon>
  )
}

/** Push mode (board toolbar): arrows pushing down onto a line. */
export function PushDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </Icon>
  )
}

/** Reset day (board toolbar): counter-clockwise arrow. */
export function ResetIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </Icon>
  )
}

/** Timeline view: stacked bars of different length and offset (Timeline | Circle switch). */
export function TimelineIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 6h9" />
      <path d="M8 12h12" />
      <path d="M6 18h8" />
    </Icon>
  )
}

/** Circle view: a ring with a quarter wedge (Timeline | Circle switch). */
export function CircleViewIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v9h9" />
    </Icon>
  )
}

/** Lessons nav entry: a light bulb. */
export function LightbulbIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
    </Icon>
  )
}

/** To-do nav entry: two ticked lines. */
export function ChecklistIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M12 6.5h8M12 13.5h8M4 20h16" />
    </Icon>
  )
}

export function ChevronsUpDownIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8 9.5L12 5.5l4 4M8 14.5l4 4 4-4" />
    </Icon>
  )
}

export function PlayCircleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM10.5 9l4.5 3-4.5 3z" />
    </Icon>
  )
}

export function UserIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20a7.5 7.5 0 0 1 15 0" />
    </Icon>
  )
}

/** "More" actions (three dots). */
export function MoreIcon(props: IconProps) {
  return (
    <Icon variant="fill" {...props}>
      <path d="M5.5 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM18.5 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z" />
    </Icon>
  )
}

/** Priority. Filled unless `fill="none"`. */
export function FlagIcon(props: IconProps) {
  return (
    <Icon fill="currentColor" {...props}>
      <path d="M6 21V4M6 5h11l-2.500 4 2.500 4H6" />
    </Icon>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 12.500h8L17 7" />
    </Icon>
  )
}

const EYE = 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'

/** Show a hidden password. */
export function EyeIcon(props: IconProps) {
  return (
    <Icon strokeWidth={1.8} {...props}>
      <path d={EYE} />
    </Icon>
  )
}

/** Hide a shown password. */
export function EyeOffIcon(props: IconProps) {
  return (
    <Icon strokeWidth={1.8} {...props}>
      <path d={`${EYE}M4 4l16 16`} />
    </Icon>
  )
}
