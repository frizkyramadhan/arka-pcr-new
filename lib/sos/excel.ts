/**
 * Kolom Excel SOS untuk export yang bisa di-import kembali.
 */
import type { Sos } from '@prisma/client'

import { displaySosEvalCode } from '@/lib/ratings'
import { SOS_FIELD_GROUPS } from '@/lib/sos/field-groups'
import { formatDisplayDate } from '@/lib/utils/date-only'

type SosExportRow = Sos & {
  commod?: { comp?: { compDesc?: string | null } | null } | null
}

const EXTRA_FIELDS = SOS_FIELD_GROUPS.flatMap(group => group.fields).filter(
  field => !['sampleDate', 'labNo', 'evalCode', 'recommendation'].includes(field.name)
)

export const SOS_SUMMARY_EXPORT_COLUMNS = [
  { header: 'Project', key: 'projectCode', width: 10 },
  { header: 'Sample Date', key: 'sampleDate', width: 14 },
  { header: 'Unit No', key: 'unitNo', width: 12 },
  { header: 'Component', key: 'compDesc', width: 20 },
  { header: 'Lab No', key: 'labNo', width: 16 },
  { header: 'Evaluation Code', key: 'evalCode', width: 16 },
  { header: 'WO No.', key: 'woNo', width: 14 },
  { header: 'Recommendation', key: 'recommendation', width: 30 },
  ...EXTRA_FIELDS.map(field => ({ header: field.label, key: field.name, width: 14 }))
]

export const SOS_UNIT_EXPORT_COLUMNS = SOS_SUMMARY_EXPORT_COLUMNS.filter(column => column.key !== 'projectCode')

function excelNumber(value: unknown) {
  if (value === null || value === undefined || value === '') return ''
  const number = Number(value)

  return Number.isFinite(number) ? number : ''
}

/** Satu baris SOS untuk sheet export; tanggal memakai format tampilan yang sama dengan grid. */
export function sosExportRow(row: SosExportRow) {
  const values: Record<string, unknown> = {
    projectCode: row.projectCode,
    sampleDate: formatDisplayDate(row.sampleDate),
    unitNo: row.unitNo,
    compDesc: row.commod?.comp?.compDesc?.trim() ?? '',
    labNo: row.labNo ?? '',
    evalCode: displaySosEvalCode(row.evalCode) ?? '',
    woNo: row.woNo ?? '',
    recommendation: row.recommendation ?? ''
  }

  for (const field of EXTRA_FIELDS) {
    const raw = row[field.name as keyof Sos]
    if (field.type === 'number') values[field.name] = excelNumber(raw)
    else if (field.type === 'boolean') values[field.name] = raw ? 'Yes' : 'No'
    else values[field.name] = raw ?? ''
  }

  return values
}
