/**
 * Kolom Excel Inspection untuk export yang bisa di-import kembali.
 */
import type { Inspection } from '@prisma/client'

import { formatDisplayDate } from '@/lib/utils/date-only'

type InspectionExportRow = Inspection & {
  commod?: { comp?: { compDesc?: string | null } | null } | null
}

export const INSPECTION_SUMMARY_EXPORT_COLUMNS = [
  { header: 'Project', key: 'projectCode', width: 10 },
  { header: 'Inspection Date', key: 'insDate', width: 16 },
  { header: 'Unit No', key: 'unitNo', width: 12 },
  { header: 'Component', key: 'compDesc', width: 20 },
  { header: 'Hour Meter', key: 'insHm', width: 12 },
  { header: 'Inspection Type', key: 'type', width: 16 },
  { header: 'Rating', key: 'rating', width: 10 },
  { header: 'WO No.', key: 'woNo', width: 14 }
]

export const INSPECTION_UNIT_EXPORT_COLUMNS = INSPECTION_SUMMARY_EXPORT_COLUMNS.filter(
  column => column.key !== 'projectCode'
)

export function inspectionExportRow(row: InspectionExportRow) {
  return {
    projectCode: row.projectCode,
    insDate: formatDisplayDate(row.insDate),
    unitNo: row.unitNo,
    compDesc: row.commod?.comp?.compDesc?.trim() ?? '',
    insHm: row.insHm ?? '',
    type: row.type,
    rating: row.rating ?? '',
    woNo: row.woNo ?? ''
  }
}
