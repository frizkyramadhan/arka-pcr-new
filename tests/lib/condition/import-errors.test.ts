/** Error import SOS/Inspection harus menyebut baris, kolom, nilai, dan alasan. */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  conditionImportErrorsFromZod,
  invalidWoNoImportError,
  sosImportColumnLabel,
  unresolvedUnitImportError
} from '@/lib/condition/import-errors'

describe('condition import errors', () => {
  it('names the missing unit value from the file', () => {
    const error = unresolvedUnitImportError(12, 'ADT 099', '', { component: 'ENGINE', labNo: '02499693' })

    expect(error.row).toBe(12)
    expect(error.column).toBe('Unit No')
    expect(error.value).toBe('ADT 099')
    expect(error.message).toContain('ADT 099')
    expect(error.component).toBe('ENGINE')
    expect(error.labNo).toBe('02499693')
  })

  it('expands Zod issues with the Excel column label and cell value', () => {
    const schema = z.object({ evalCode: z.enum(['A', 'B', 'C']) })
    const parsed = schema.safeParse({ evalCode: 'Z' })
    expect(parsed.success).toBe(false)
    if (parsed.success) return

    const errors = conditionImportErrorsFromZod(
      4,
      { evalCode: 'Z' },
      parsed.error,
      sosImportColumnLabel,
      { unitNo: 'DZ 039', component: 'TRANSMISSION' }
    )

    expect(errors).toHaveLength(1)
    expect(errors[0].column).toBe('Evaluation Code')
    expect(errors[0].value).toBe('Z')
    expect(errors[0].message).toContain('Evaluation Code')
    expect(errors[0].unitNo).toBe('DZ 039')
  })

  it('rejects a WO number without digits', () => {
    const error = invalidWoNoImportError(8, 'WO#', { unitNo: 'WL 001' })

    expect(error?.column).toBe('WO No.')
    expect(error?.value).toBe('WO#')
    expect(error?.message).toContain('digits')
  })
})
