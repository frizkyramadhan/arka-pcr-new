/**
 * Error import Excel SOS/Inspection — baris, kolom, nilai, dan pesan lengkap untuk UI.
 */
import type { ZodError } from 'zod'

import { SOS_FIELD_GROUPS } from '@/lib/sos/field-groups'

export type ConditionImportError = {
  row: number
  column: string
  value: string | null
  message: string
  unitNo?: string | null
  component?: string | null
  labNo?: string | null
  type?: string | null
}

export type ConditionImportRowContext = {
  unitNo?: string | null
  component?: string | null
  labNo?: string | null
  type?: string | null
}

const SOS_IMPORT_COLUMN_LABELS: Record<string, string> = {
  fleetUnitId: 'Unit No',
  fleetEquipmentId: 'Unit No',
  idMod: 'Component',
  sampleDate: 'Sample Date',
  woNo: 'WO No.',
  type: 'Type'
}

for (const group of SOS_FIELD_GROUPS) {
  for (const field of group.fields) {
    SOS_IMPORT_COLUMN_LABELS[field.name] = field.label
  }
}

export const INSPECTION_IMPORT_COLUMN_LABELS: Record<string, string> = {
  fleetUnitId: 'Unit No',
  fleetEquipmentId: 'Unit No',
  idMod: 'Component',
  type: 'Inspection Type',
  insDate: 'Inspection Date',
  insHm: 'Hour Meter',
  rating: 'Rating',
  woNo: 'WO No.'
}

export function formatImportCellValue(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null
  if (value instanceof Date) return value.toISOString().slice(0, 10)

  return String(value)
}

export function conditionImportError(
  row: number,
  column: string,
  value: unknown,
  message: string,
  context: ConditionImportRowContext = {}
): ConditionImportError {
  return {
    row,
    column,
    value: formatImportCellValue(value),
    message,
    unitNo: context.unitNo || null,
    component: context.component || null,
    labNo: context.labNo || null,
    type: context.type || null
  }
}

export function sosImportColumnLabel(field: string): string {
  return SOS_IMPORT_COLUMN_LABELS[field] ?? field
}

export function inspectionImportColumnLabel(field: string): string {
  return INSPECTION_IMPORT_COLUMN_LABELS[field] ?? field
}

/** Ubah issue Zod jadi error per kolom, lengkap dengan nilai sel. */
export function conditionImportErrorsFromZod(
  row: number,
  values: Record<string, unknown>,
  error: ZodError,
  columnLabel: (field: string) => string,
  context: ConditionImportRowContext = {}
): ConditionImportError[] {
  return error.issues.map(issue => {
    const field = String(issue.path[0] ?? 'data')
    const column = columnLabel(field)
    const raw = values[field]

    return conditionImportError(row, column, raw, `${column}: ${issue.message}`, context)
  })
}

/** Pesan unit tidak ketemu, termasuk nilai yang dibaca dari file. */
export function unresolvedUnitImportError(
  row: number,
  unitNo: string,
  fleetId: string,
  context: ConditionImportRowContext = {}
): ConditionImportError {
  if (unitNo) {
    return conditionImportError(
      row,
      'Unit No',
      unitNo,
      `Unit "${unitNo}" was not found or is outside your project scope`,
      context
    )
  }

  if (fleetId) {
    return conditionImportError(
      row,
      'Fleet Unit ID',
      fleetId,
      `Fleet unit ID "${fleetId}" was not found or is outside your project scope`,
      context
    )
  }

  return conditionImportError(row, 'Unit No', null, 'Unit is required', context)
}

/** WO yang diisi tapi tidak punya digit tidak boleh jadi kosong tanpa penjelasan. */
export function invalidWoNoImportError(
  row: number,
  raw: unknown,
  context: ConditionImportRowContext = {}
): ConditionImportError | null {
  if (raw === null || raw === undefined || raw === '') return null

  const text = String(raw).trim()
  if (!text) return null
  if (text.replace(/\D/g, '')) return null

  return conditionImportError(row, 'WO No.', text, 'WO No. must contain digits', context)
}
