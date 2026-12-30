import type { ComponentType } from 'react'
import { BarChartIcon, CalendarIcon, RepeatIcon, type IconProps } from '../../../components/icons/index.ts'
import type { SlideIconName } from '../types/walkthrough.ts'

/** Slide icon tiles, from the shared Milos icon set. Buddy's slide shows his face instead. */
export const SLIDE_ICONS: Record<Exclude<SlideIconName, 'buddy'>, ComponentType<IconProps>> = {
  calendar: CalendarIcon,
  repeat: RepeatIcon,
  chart: BarChartIcon,
}
