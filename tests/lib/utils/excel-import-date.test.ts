/** Parser tanggal import SOS/Inspection — semua format yang umum di Excel. */
import { describe, expect, it } from 'vitest'

import { parseConditionExcelDate } from '@/lib/utils/excel-import-date'
import { toIsoDateOnly } from '@/lib/utils/date-only'

function iso(value: unknown, text?: string) {
  const parsed = parseConditionExcelDate(value, text)
  expect(parsed.ok).toBe(true)
  if (!parsed.ok) return null

  return toIsoDateOnly(parsed.date)
}

describe('parseConditionExcelDate', () => {
  it('accepts export display dates and month names', () => {
    expect(iso('11 Jan 2025')).toBe('2025-01-11')
    expect(iso('11 January 2025')).toBe('2025-01-11')
    expect(iso('11-Jan-2025')).toBe('2025-01-11')
    expect(iso('11/Jan/2025')).toBe('2025-01-11')
    expect(iso('Jan 11, 2025')).toBe('2025-01-11')
    expect(iso('11 Januari 2025')).toBe('2025-01-11')
    expect(iso('29 Mei 2016')).toBe('2016-05-29')
  })

  it('accepts ISO, locale numeric, and two-digit years', () => {
    expect(iso('2026-01-15')).toBe('2026-01-15')
    expect(iso('2026/01/15')).toBe('2026-01-15')
    expect(iso('2026-01-15T00:00:00.000Z')).toBe('2026-01-15')
    expect(iso('15/01/2026')).toBe('2026-01-15')
    expect(iso('15-01-2026')).toBe('2026-01-15')
    expect(iso('15.01.2026')).toBe('2026-01-15')
    expect(iso('15/01/26')).toBe('2026-01-15')
    expect(iso('01/15/2026')).toBe('2026-01-15')
  })

  it('prefers dd/mm/yyyy when the numeric date is ambiguous', () => {
    expect(iso('01/02/2026')).toBe('2026-02-01')
  })

  it('accepts Excel Date objects, serials, and formatted cell text', () => {
    expect(iso(new Date(2025, 0, 11))).toBe('2025-01-11')
    const serial = (Date.UTC(2025, 0, 11) - Date.UTC(1899, 11, 30)) / 86400000
    expect(iso(serial)).toBe('2025-01-11')
    expect(iso(new Date(2025, 0, 11), '11 Jan 2025')).toBe('2025-01-11')
    expect(iso(serial, '15/01/2025')).toBe('2025-01-15')
  })

  it('rejects impossible calendar dates', () => {
    expect(parseConditionExcelDate('31/02/2026').ok).toBe(false)
    expect(parseConditionExcelDate('').ok).toBe(false)
  })
})
