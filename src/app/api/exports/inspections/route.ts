import type { NextRequest } from 'next/server'
import ExcelJS from 'exceljs'
import { NextResponse } from 'next/server'

import { INSPECTION_SUMMARY_EXPORT_COLUMNS, inspectionExportRow } from '@/lib/inspection/excel'
import { getInspectionTypeByCode } from '@/lib/inspection/types'
import { listInspectionRecords } from '@/lib/inspection/service'
import { normalizeEvalCode, RATING_EXCEL_COLOR, type SosRating } from '@/lib/ratings'
import { requireInspectionExport } from '@/lib/rbac/condition-record-access'
import { requireSession } from '@/lib/utils/api-auth'
import { parseListSearch } from '@/lib/utils/list-search'

function applyRatingColor(cell: ExcelJS.Cell, rating: string | null | undefined) {
  const normalized = normalizeEvalCode(rating)
  if (!normalized) return

  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: RATING_EXCEL_COLOR[normalized as SosRating] }
  }
  cell.font = { color: { argb: 'FFFFFFFF' }, bold: true }
}

export async function GET(request: NextRequest) {
  const session = await requireSession(request)
  if (session instanceof NextResponse) return session

  const forbidden = requireInspectionExport(session)
  if (forbidden) return forbidden

  const { searchParams } = request.nextUrl
  const type = searchParams.get('type')

  const rows = await listInspectionRecords(session, {
    projectCode: searchParams.get('projectCode'),
    type,
    rating: searchParams.get('rating'),
    idMod: searchParams.get('idMod') ? Number(searchParams.get('idMod')) : null,
    fleetUnitId:
      searchParams.get('fleetUnitId') ?? searchParams.get('fleetEquipmentId')
        ? Number(searchParams.get('fleetUnitId') ?? searchParams.get('fleetEquipmentId'))
        : null,
    insDateFrom: searchParams.get('insDateFrom'),
    insDateTo: searchParams.get('insDateTo'),
    woNo: searchParams.get('woNo'),
    search: parseListSearch(searchParams)
  })

  const typeMeta = type ? getInspectionTypeByCode(type) : null
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet(typeMeta?.label ?? 'Inspections')

  sheet.columns = INSPECTION_SUMMARY_EXPORT_COLUMNS
  sheet.getRow(1).font = { bold: true }

  const ratingColumn = INSPECTION_SUMMARY_EXPORT_COLUMNS.findIndex(column => column.key === 'rating') + 1

  for (const row of rows) {
    const excelRow = sheet.addRow(inspectionExportRow(row))
    applyRatingColor(excelRow.getCell(ratingColumn), row.rating)
  }

  const buffer = await workbook.xlsx.writeBuffer()

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="inspection-summary.xlsx"'
    }
  })
}
