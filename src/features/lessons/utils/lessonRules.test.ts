import { describe, expect, it } from 'vitest'
import { LESSON_REQUIRED, LESSON_TEXT_MAX, LESSON_TOO_LONG, lessonLimitMessage, validateLessonText } from './lessonRules.ts'

describe('validateLessonText', () => {
  it('requires text', () => {
    for (const blank of [null, undefined, '', '   \n\t ']) {
      expect(validateLessonText(blank)).toEqual({ ok: false, message: LESSON_REQUIRED })
    }
  })

  it('allows exactly 1000 characters and refuses 1001', () => {
    const max = 'a'.repeat(LESSON_TEXT_MAX)
    expect(validateLessonText(max)).toEqual({ ok: true, text: max })
    expect(validateLessonText(max + 'a')).toEqual({ ok: false, message: LESSON_TOO_LONG })
  })

  it('counts length after trimming and returns the trimmed text', () => {
    const max = 'a'.repeat(LESSON_TEXT_MAX)
    expect(validateLessonText(`  ${max}\n `)).toEqual({ ok: true, text: max })
    expect(validateLessonText('  Sleep early \n')).toEqual({ ok: true, text: 'Sleep early' })
  })

  it('keeps line breaks inside the text', () => {
    expect(validateLessonText('one\ntwo')).toEqual({ ok: true, text: 'one\ntwo' })
  })
})

describe('lessonLimitMessage', () => {
  it('names the limit', () => {
    expect(lessonLimitMessage(100)).toBe('You can have up to 100 lessons.')
  })
})
