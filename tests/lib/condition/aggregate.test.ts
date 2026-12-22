import { describe, expect, it } from 'vitest'

import {
  computeOverallCondition,
  evaluateInspectionCondition,
  evaluateOverallCondition,
  evaluateSosCondition,
  pickDisplaySosRating
} from '@/lib/condition/aggregate'
import { displaySosEvalCode, normalizeEvalCodeForStorage, toSingleLetterSosRating } from '@/lib/ratings'

describe('evaluateInspectionCondition', () => {
  it('returns NORMAL for A/B without C or X', () => {
    expect(evaluateInspectionCondition(['A', 'B'])).toBe('NORMAL')
    expect(evaluateInspectionCondition(['B', 'B'])).toBe('NORMAL')
  })

  it('returns ATTENTION for exactly one C without X', () => {
    expect(evaluateInspectionCondition(['A', 'C', 'B'])).toBe('ATTENTION')
    expect(evaluateInspectionCondition(['C'])).toBe('ATTENTION')
  })

  it('returns CRITICAL for multiple C or any X', () => {
    expect(evaluateInspectionCondition(['C', 'C'])).toBe('CRITICAL')
    expect(evaluateInspectionCondition(['A', 'X'])).toBe('CRITICAL')
  })
})

describe('evaluateSosCondition', () => {
  it('returns NORMAL when any good SOS code exists', () => {
    expect(evaluateSosCondition(['A', 'D'])).toBe('NORMAL')
    expect(evaluateSosCondition(['Normal'])).toBe('NORMAL')
  })

  it('returns ATTENTION for C without good codes', () => {
    expect(evaluateSosCondition(['C'])).toBe('ATTENTION')
  })

  it('matches legacy regex quirk: Attention contains A → NORMAL', () => {
    expect(evaluateSosCondition(['Attention'])).toBe('NORMAL')
  })

  it('returns CRITICAL for D, X, or Urgent without good codes', () => {
    expect(evaluateSosCondition(['D'])).toBe('CRITICAL')
    expect(evaluateSosCondition(['Urgent'])).toBe('CRITICAL')
  })
})

describe('evaluateOverallCondition', () => {
  it('prefers inspection over SOS', () => {
    expect(
      evaluateOverallCondition({
        inspections: ['A'],
        sosCodes: ['D']
      })
    ).toBe('NORMAL')
  })

  it('falls back to SOS when no inspection ratings', () => {
    expect(
      evaluateOverallCondition({
        inspections: [],
        sosCodes: ['Urgent']
      })
    ).toBe('CRITICAL')
  })

  it('returns null when both sources are empty', () => {
    expect(evaluateOverallCondition({ inspections: [], sosCodes: [] })).toBeNull()
  })
})

describe('normalizeEvalCodeForStorage', () => {
  it('restores eval labels that were truncated to 5 characters', () => {
    expect(normalizeEvalCodeForStorage('Norma')).toBe('Normal')
    expect(normalizeEvalCodeForStorage('Atten')).toBe('Attention')
    expect(normalizeEvalCodeForStorage('Urgen')).toBe('Urgent')
    expect(normalizeEvalCodeForStorage('A')).toBe('A')
    expect(displaySosEvalCode('Atten')).toBe('Attention')
    expect(displaySosEvalCode('Norma')).toBe('Normal')
    expect(displaySosEvalCode('Urgen')).toBe('Urgent')
    expect(displaySosEvalCode('NAR')).toBe('NAR')
  })
})

describe('pickDisplaySosRating', () => {
  it('keeps full eval labels, including ones longer than 5 characters', () => {
    expect(pickDisplaySosRating(['Urgent'])).toBe('Urgent')
    expect(pickDisplaySosRating(['Attention'])).toBe('Attention')
    expect(pickDisplaySosRating(['Normal'])).toBe('Normal')
    expect(pickDisplaySosRating(['A', 'Urgent'])).toBe('Urgent')
  })
})

describe('toSingleLetterSosRating', () => {
  it('maps long eval labels onto the varchar(1) forecast column', () => {
    expect(toSingleLetterSosRating('A')).toBe('A')
    expect(toSingleLetterSosRating('Urgent')).toBe('C')
    expect(toSingleLetterSosRating('Attention')).toBe('B')
    expect(toSingleLetterSosRating('Normal')).toBe('A')
    expect(toSingleLetterSosRating('D')).toBe('D')
  })
})

describe('computeOverallCondition', () => {
  it('uses inspection path when any inspection rating exists', () => {
    expect(
      computeOverallCondition({
        sosRating: 'D',
        sosCodes: ['D'],
        fcRating: 'C',
        mpsRating: null,
        viRating: null,
        ta2Rating: null,
        edRating: null
      })
    ).toBe('ATTENTION')
  })
})
