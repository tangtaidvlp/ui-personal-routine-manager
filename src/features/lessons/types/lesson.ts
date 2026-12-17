/** Self lessons (specs/F029-self-lessons, contracts/lessons-api.md). */

export type Lesson = {
  id: string
  text: string
  createdAt: string
  updatedAt: string
}

export type LessonList = {
  /** Newest first. */
  lessons: Lesson[]
  /** How many lessons a user may have (app setting). */
  limit: number
}
