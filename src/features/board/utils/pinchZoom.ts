import { normalizeZoom } from '../../settings/utils/settingsSchema.ts'

type Point = { clientX: number; clientY: number }

export const fingerDistance = (a: Point, b: Point) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)

/** The zoom for two fingers now `distance` apart that started `startDistance` apart, on the usual steps and limits. */
export function pinchZoom(startZoom: number, startDistance: number, distance: number): number {
  return startDistance > 0 ? normalizeZoom((startZoom * distance) / startDistance) : startZoom
}
