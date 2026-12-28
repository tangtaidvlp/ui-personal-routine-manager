import Icon, { type IconProps } from './Icon'

/* Milos icon set, exported from the "Milos – Personal Routine Manager" Figma file.
   All icons use a 24×24 grid and currentColor. */

/** Routine Buddy avatar / AI spark. */
export function SparkIcon(props: IconProps) {
  return (
    <Icon variant="fill" {...props}>
      <path d="M12 3l1.9 4.8L19 10l-5.1 2.2L12 17l-1.9-4.8L5 10l5.1-2.2L12 3z" />
    </Icon>
  )
}

/** Buddy: a large curved spark with two small ones (launcher and chat avatar). */
export function BuddyIcon(props: IconProps) {
  return (
    <Icon variant="fill" {...props}>
      <path d="M10 5Q11 12 18 13Q11 14 10 21Q9 14 2 13Q9 12 10 5Z" />
      <path d="M18.5 2Q19 5 22 5.5Q19 6 18.5 9Q18 6 15 5.5Q18 5 18.5 2Z" />
      <path d="M19.5 16.5Q19.8 18.7 22 19Q19.8 19.3 19.5 21.5Q19.2 19.3 17 19Q19.2 18.7 19.5 16.5Z" />
    </Icon>
  )
}

/** Spark with a small companion star (intro slide 4: "Let Routine Buddy do the work"). */
export function SparklesIcon(props: IconProps) {
  return (
    <Icon variant="fill" {...props}>
      <path d="M12 3l1.9 4.8L19 10l-5.1 2.2L12 17l-1.9-4.8L5 10l5.1-2.2L12 3z" />
      <path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" />
    </Icon>
  )
}

/** Send message (chat composer, mobile chat button). */
export function SendIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M22 2L11 13" />
      <path d="M22 2L15 22l-4-9-9-4 20-7z" />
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

/** Add task (FAB), zoom in. */
export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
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
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Icon>
  )
}

/** Intro slide 2: "How a day works" (each day repeats the routine). */
export function RepeatIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </Icon>
  )
}

/** Intro slide 3: "See how you really spend your time". */
export function BarChartIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 20V11M10 20V5M16 20v-7M21 20H3" />
    </Icon>
  )
}

/** Personal Target page (F013): goals. */
export function TargetIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </Icon>
  )
}

/** Open the sidebar on narrow screens (burger). */
export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" />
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
      <path d="M3 7l2 2 3-4M3 17l2 2 3-4M12 7h9M12 17h9" />
    </Icon>
  )
}
