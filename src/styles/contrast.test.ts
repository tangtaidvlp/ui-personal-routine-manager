import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseHex, readThemeTokens, readTokens } from './contrast.ts'

describe('contrast maths', () => {
  it('parses short and long hex', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255])
    expect(parseHex('#1A6FD4')).toEqual([26, 111, 212])
  })

  it('computes WCAG ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrastRatio('#777777', '#777777')).toBe(1)
  })

  it('resolves var() chains', () => {
    const tokens = readTokens(':root { --a: #123456; --b: var(--a); --c: var(--b); }')
    expect(tokens['--c']).toBe('#123456')
  })
})

// Pairs from specs/.done.F002-ui-refactoring/contracts/style-tokens.md "Contrast pairs" (FR-019).
const css = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8')
const THEMES = { light: readThemeTokens(css, 'light'), dark: readThemeTokens(css, 'dark') }

const AA_PAIRS: [string, string][] = [
  ['--color-text-primary', '--color-bg-surface'],
  ['--color-text-secondary', '--color-bg-surface'],
  ['--color-text-on-accent', '--color-accent'],
  ['--color-text-on-accent', '--color-brand-bar'],
  ['--color-accent-text', '--color-accent-soft'],
  ['--color-danger', '--color-bg-surface'],
  // Sign-in: "new code" message and the sample day rows.
  ['--color-praise-text', '--color-bg-surface'],
  ['--color-secondary-text', '--color-bg-surface'],
  ['--color-text-primary', '--color-success-soft'],
  ['--color-text-secondary', '--color-success-soft'],
  ['--color-text-secondary', '--color-task-current-bg'],
  ['--color-text-secondary', '--color-bg-app'],
  ['--color-text-secondary', '--color-bg-subtle'],
  ['--color-text-primary', '--color-buddy-bg'],
  // The "Need me?" button.
  ['--color-buddy-text', '--color-buddy-bg'],
  // Buddy's error bubble.
  ['--color-danger', '--color-buddy-bg'],
  ['--color-text-on-accent', '--color-now'],
  ['--color-text-on-accent', '--color-secondary'],
  ['--color-accent-text', '--color-bg-surface'],
  // Today's to-do panel.
  ['--color-text-primary', '--color-todo-panel-bg'],
  ['--color-text-secondary', '--color-todo-panel-bg'],
  ['--color-danger', '--color-todo-panel-bg'],
  // Circle: the Done pill.
  ['--color-text-on-accent', '--color-clock-done-bg'],
  // Analytics rows.
  ['--color-text-primary', '--color-praise-bg'],
  ['--color-praise-text', '--color-praise-bg'],
  ['--color-text-primary', '--color-accent-soft'],
  ['--color-text-secondary', '--color-accent-soft'],
  // Lessons paper.
  ['--color-paper-ink', '--color-paper'],
  ['--color-paper-muted', '--color-paper'],
  ['--color-paper-date', '--color-paper'],
  ['--color-danger', '--color-paper'],
  // Picked category buttons.
  ...['green', 'teal', 'blue', 'purple', 'pink', 'orange', 'slate', 'none'].map(
    (id): [string, string] => ['--color-text-on-accent', `--color-category-picked-${id}`],
  ),
  // To-do blocks and the priority switch (F037).
  ['--color-task-ink', '--color-todo-bg'],
  ['--color-text-secondary', '--color-todo-bg'],
  ['--color-danger', '--color-todo-bg'],
  ...['high', 'medium', 'low'].flatMap((id): [string, string][] => [
    ['--color-task-ink', `--color-priority-${id}-bg`],
    ['--color-text-secondary', `--color-priority-${id}-bg`],
    ['--color-danger', `--color-priority-${id}-bg`],
    ['--color-text-on-accent', `--color-priority-${id}-picked`],
    [`--color-priority-${id}-text`, '--color-bg-surface'],
  ]),
  // Buddy tone cards.
  ['--color-text-primary', '--color-bg-subtle'],
  // Reflection's "unplanned" chip.
  ['--color-text-primary', '--color-task-current-bg'],
  // Setup steps (F045): the step number on its colour. The blue panel is text-on-accent on accent, above.
  ...[1, 2, 3].map((step): [string, string] => ['--color-step-ink', `--color-step-${step}`]),
  // Task-card backgrounds come from the backend palette (specs/F005); their contrast is checked by
  // TaskPaletteContrastTest in ms-personal-routine-manager.
]

// Both themes must pass the same pairs (specs/F005 FR-022).
describe.each(Object.entries(THEMES))('design token contrast (%s theme)', (_theme, tokens) => {
  it.each(AA_PAIRS)('%s on %s reaches 4.5:1', (fg, bg) => {
    expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5)
  })

  // Day & night clock face (T004).
  it.each([
    ['--color-clock-night-ink', '--color-clock-night-band'],
    ['--color-clock-day-ink', '--color-clock-day-band'],
  ])('%s on %s reaches 4.5:1', (fg, bg) => {
    expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5)
  })

  it.each([
    ['--color-clock-night-tone', '--color-bg-surface'],
    ['--color-clock-day-tone', '--color-bg-surface'],
  ])('%s on %s reaches 3:1', (fg, bg) => {
    expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(3)
  })

  // Hint text in empty fields (F031 FR-005).
  it('--color-text-placeholder on --color-bg-surface reaches 3:1', () => {
    expect(contrastRatio(tokens['--color-text-placeholder'], tokens['--color-bg-surface'])).toBeGreaterThanOrEqual(3)
  })

  it('--color-text-muted on --color-bg-surface reaches 3:1', () => {
    expect(contrastRatio(tokens['--color-text-muted'], tokens['--color-bg-surface'])).toBeGreaterThanOrEqual(3)
  })
})

describe('readThemeTokens', () => {
  it('keeps light values out of the dark overrides and vice versa', () => {
    const sample = ':root { --a: #111111; --b: var(--a); } :root[data-theme="dark"] { --a: #EEEEEE; }'
    expect(readThemeTokens(sample, 'light')['--b']).toBe('#111111')
    expect(readThemeTokens(sample, 'dark')['--b']).toBe('#EEEEEE')
  })
})
