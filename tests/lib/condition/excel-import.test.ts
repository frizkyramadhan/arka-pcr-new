/** Header export SOS/Inspection harus dikenali saat file yang sama di-import ulang. */
import { describe, expect, it } from 'vitest'

import {
  findHeaderColumn,
  normalizeExcelHeader,
  resolveIdMod,
  resolveInspectionType,
  sosHeaderColumn
} from '@/lib/condition/excel-import'
import { INSPECTION_SUMMARY_EXPORT_COLUMNS } from '@/lib/inspection/excel'
import { SOS_SUMMARY_EXPORT_COLUMNS } from '@/lib/sos/excel'

describe('condition excel import headers', () => {
  it('normalizes export headers used by SOS and Inspection', () => {
    expect(normalizeExcelHeader('WO No.')).toBe('wo no')
    expect(normalizeExcelHeader('Evaluation Code')).toBe('evaluation code')
    expect(normalizeExcelHeader('Sample Date')).toBe('sample date')
  })

  it('maps SOS export headers to import fields without id_mod', () => {
    const headers = SOS_SUMMARY_EXPORT_COLUMNS.map((column, index) => ({
      colNumber: index + 1,
      key: normalizeExcelHeader(column.header)
    }))

    expect(SOS_SUMMARY_EXPORT_COLUMNS.some(column => column.key === 'idMod')).toBe(false)
    expect(sosHeaderColumn(headers, 'sampleDate')).toBe(2)
    expect(sosHeaderColumn(headers, 'unitNo')).toBe(3)
    expect(sosHeaderColumn(headers, 'component')).toBe(4)
    expect(sosHeaderColumn(headers, 'idMod')).toBe(-1)
    expect(sosHeaderColumn(headers, 'evalCode')).toBe(6)
    expect(sosHeaderColumn(headers, 'woNo')).toBe(7)
  })

  it('keeps Inspection export free of id_mod and maps Component', () => {
    const headers = INSPECTION_SUMMARY_EXPORT_COLUMNS.map((column, index) => ({
      colNumber: index + 1,
      key: normalizeExcelHeader(column.header)
    }))

    expect(INSPECTION_SUMMARY_EXPORT_COLUMNS.some(column => column.key === 'idMod')).toBe(false)
    expect(findHeaderColumn(headers, ['Component'])).toBe(4)
    expect(findHeaderColumn(headers, ['id_mod'])).toBe(-1)
  })

  it('resolves component by trimmed name and still accepts old id_mod files', () => {
    const commodities = [{ idMod: 10, name: 'ENGINE' }]

    expect(resolveIdMod(commodities, null, 'ENGINE ')).toEqual({ idMod: 10 })
    expect(resolveIdMod(commodities, 10, '')).toEqual({ idMod: 10 })
    expect(resolveIdMod(commodities, null, '')).toEqual({ error: 'missing component' })
    expect(resolveInspectionType('MPS')).toBe('MPS')
    expect(resolveInspectionType('Magnetic Plug')).toBe('MPS')
    expect(findHeaderColumn([{ colNumber: 1, key: 'inspection type' }], ['Inspection Type'])).toBe(1)
  })
})
