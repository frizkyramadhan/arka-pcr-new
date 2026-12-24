/** Duplikat import SOS/Inspection dan pengisian kolom dari file Excel. */
import { describe, expect, it } from 'vitest'

import {
  isSameInspectionImportIdentity,
  isSameSosImportIdentity,
  mergeInspectionImportRow,
  mergeSosImportRow
} from '@/lib/condition/import-merge'
import { sameCalendarDate, sosHeaderColumn, normalizeExcelHeader } from '@/lib/condition/excel-import'
import { SOS_SUMMARY_EXPORT_COLUMNS } from '@/lib/sos/excel'

describe('condition import duplicate and column fill', () => {
  it('maps every SOS export column so import can fill it', () => {
    const headers = SOS_SUMMARY_EXPORT_COLUMNS.map((column, index) => ({
      colNumber: index + 1,
      key: normalizeExcelHeader(column.header)
    }))

    for (const column of SOS_SUMMARY_EXPORT_COLUMNS) {
      if (column.key === 'projectCode' || column.key === 'compDesc') continue

      const field = column.key === 'compDesc' ? 'component' : column.key
      expect(sosHeaderColumn(headers, field)).toBeGreaterThan(0)
    }

    expect(sosHeaderColumn(headers, 'evalCode')).toBe(6)
    expect(sosHeaderColumn(headers, 'component')).toBe(4)
  })

  it('treats SOS rows as duplicate only when unit identity columns match', () => {
    const existing = { sampleDate: '2026-12-03', labNo: '02499693' }

    expect(isSameSosImportIdentity(existing, { sampleDate: '2026-12-03', labNo: '02499693' }, sameCalendarDate)).toBe(true)
    expect(isSameSosImportIdentity(existing, { sampleDate: '2026-12-03', labNo: 'OTHER' }, sameCalendarDate)).toBe(false)
    expect(isSameSosImportIdentity(existing, { sampleDate: '2026-12-04', labNo: '02499693' }, sameCalendarDate)).toBe(false)
  })

  it('fills empty SOS eval and lab columns from the file', () => {
    const patch = mergeSosImportRow(
      { evalCode: null, labName: null, fe: null, oilChange: false, woNo: null },
      { evalCode: 'A', labName: 'Lab ABC', fe: 12.5, woNo: '265157318' }
    )

    expect(patch?.evalCode).toBe('A')
    expect(patch?.labName).toBe('Lab ABC')
    expect(patch?.fe).toBe(12.5)
    expect(patch?.woNo).toBe('265157318')
  })

  it('skips SOS update when file columns already match the record', () => {
    const patch = mergeSosImportRow(
      { evalCode: 'A', labNo: '02499693', fe: 12.5, oilChange: false },
      { evalCode: 'A', labNo: '02499693', fe: 12.5 }
    )

    expect(patch).toBeNull()
  })

  it('treats inspection rows as duplicate by date and type, then fills rating', () => {
    expect(
      isSameInspectionImportIdentity(
        { insDate: '2026-01-15', type: 'MPS' },
        { insDate: '2026-01-15', type: 'MPS' },
        sameCalendarDate
      )
    ).toBe(true)

    const patch = mergeInspectionImportRow(
      { insHm: 100, rating: 'B', woNo: null },
      { insHm: 120, rating: 'A', woNo: '265100002' }
    )

    expect(patch).toEqual({ insHm: 120, rating: 'A', woNo: '265100002' })
  })
})
