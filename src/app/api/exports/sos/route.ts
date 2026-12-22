import type { NextRequest } from 'next/server'
import ExcelJS from 'exceljs'
import { NextResponse } from 'next/server'

import { normalizeEvalCode, RATING_EXCEL_COLOR, type SosRating } from '@/lib/ratings'
import { SOS_SUMMARY_EXPORT_COLUMNS, sosExportRow } from '@/lib/sos/excel'
import { listSosRecords } from '@/lib/sos/service'
import { requireSosExport } from '@/lib/rbac/condition-record-access'
import { requireSession } from '@/lib/utils/api-auth'
import { parseListSearch } from '@/lib/utils/list-search'

function applyEvalColor(cell: ExcelJS.Cell, evalCode: string | null | undefined) {
  const rating = normalizeEvalCode(evalCode)
  if (!rating) return

  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: RATING_EXCEL_COLOR[rating as SosRating] }
  }
  cell.font = { color: { argb: 'FFFFFFFF' }, bold: true }
}

export async function GET(request: NextRequest) {
  const session = await requireSession(request)
  if (session instanceof NextResponse) return session

  const forbidden = requireSosExport(session)
  if (forbidden) return forbidden

  const { searchParams } = request.nextUrl

  const rows = await listSosRecords(session, {
    projectCode: searchParams.get('projectCode'),
    fleetUnitId:
      searchParams.get('fleetUnitId') ?? searchParams.get('fleetEquipmentId')
        ? Number(searchParams.get('fleetUnitId') ?? searchParams.get('fleetEquipmentId'))
        : null,
    evalCode: searchParams.get('evalCode'),
    idMod: searchParams.get('idMod') ? Number(searchParams.get('idMod')) : null,
    sampleDateFrom: searchParams.get('sampleDateFrom'),
    sampleDateTo: searchParams.get('sampleDateTo'),
    woNo: searchParams.get('woNo'),
    search: parseListSearch(searchParams)
  })

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('SOS Summary')

  sheet.columns = SOS_SUMMARY_EXPORT_COLUMNS
  sheet.getRow(1).font = { bold: true }

  const evalColumn = SOS_SUMMARY_EXPORT_COLUMNS.findIndex(column => column.key === 'evalCode') + 1

  for (const row of rows) {
    const excelRow = sheet.addRow(sosExportRow(row))
    applyEvalColor(excelRow.getCell(evalColumn), row.evalCode)
  }

  const buffer = await workbook.xlsx.writeBuffer()

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="sos-summary.xlsx"'
    }
  })
}
