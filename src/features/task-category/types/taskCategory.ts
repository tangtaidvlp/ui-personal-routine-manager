/** A user's task category (specs/F026 contracts/categories-api.md). `includes` and `purpose` are null when empty. */
export type TaskCategory = {
  id: string
  name: string
  includes: string | null
  purpose: string | null
  /** Palette id. */
  color: string
}

/** `color: null` lets the server pick one. */
export type TaskCategoryInput = { name: string; includes: string; purpose: string; color: string | null }

/** Mirrors the backend limits. */
export const CATEGORY_NAME_MAX = 40
export const CATEGORY_TEXT_MAX = 300
