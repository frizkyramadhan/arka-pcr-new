import type { NextRequest } from 'next/server'
import ExcelJS from 'exceljs'
import { NextResponse } from 'next/server'

import { normalizeEvalCode, RATING_EXCEL_COLOR, type SosRating } from '@/lib/ratings'
import { SOS_UNIT_EXPORT_COLUMNS, sosExportRow } from '@/lib/sos/excel'
import { listSosRecords } from '@/lib/sos/service'
import { requireSosExport } from '@/lib/rbac/condition-record-access'
import { requireSession } from '@/lib/utils/api-auth'

type RouteContext = {
  params: { fleetId: string }
}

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

export async function GET(request: NextRequest, { params }: RouteContext) {
  const session = await requireSession(request)
  if (session instanceof NextResponse) return session

  const forbidden = requireSosExport(session)
  if (forbidden) return forbidden

  const fleetUnitId = Number(params.fleetId)
  if (Number.isNaN(fleetUnitId)) {
    return NextResponse.json({ error: 'Invalid equipment id' }, { status: 400 })
  }

  const rows = await listSosRecords(session, { fleetUnitId })

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('SOS')

  sheet.columns = SOS_UNIT_EXPORT_COLUMNS
  sheet.getRow(1).font = { bold: true }

  const evalColumn = SOS_UNIT_EXPORT_COLUMNS.findIndex(column => column.key === 'evalCode') + 1

  for (const row of rows) {
    const excelRow = sheet.addRow(sosExportRow(row))
    applyEvalColor(excelRow.getCell(evalColumn), row.evalCode)
  }

  const buffer = await workbook.xlsx.writeBuffer()

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="sos-${fleetUnitId}.xlsx"`
    }
  })
}
