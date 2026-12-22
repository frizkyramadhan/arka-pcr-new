/** Nomor WO SOS/Inspection opsional; string kosong disimpan sebagai null. */
import { describe, expect, it } from 'vitest'

import { inspectionCreateSchema, inspectionUpdateSchema } from '@/lib/validations/inspection'
import { sosCreateSchema, sosUpdateSchema } from '@/lib/validations/sos'

describe('condition record WO number', () => {
  it('keeps SOS and Inspection WO nullable', () => {
    const sos = sosCreateSchema.parse({
      fleetUnitId: 1,
      idMod: 2,
      sampleDate: '2026-12-22',
      woNo: ''
    })
    const inspection = inspectionCreateSchema.parse({
      fleetUnitId: 1,
      idMod: 2,
      type: 'VI',
      insDate: '2026-12-22',
      rating: 'A',
      woNo: null
    })

    expect(sos.woNo).toBeNull()
    expect(inspection.woNo).toBeNull()
  })

  it('stores SAP WO digits only', () => {
    const sos = sosCreateSchema.parse({
      fleetUnitId: 1,
      idMod: 2,
      sampleDate: '2026-12-22',
      woNo: 'WO 265171001'
    })

    expect(sos.woNo).toBe('265171001')
  })

  it('does not clear WO on partial update when the field is omitted', () => {
    expect(sosUpdateSchema.parse({ labNo: 'LAB-1' }).woNo).toBeUndefined()
    expect(inspectionUpdateSchema.parse({ rating: 'B' }).woNo).toBeUndefined()
  })
})
