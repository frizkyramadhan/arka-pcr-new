/**
 * Import Excel Inspection — menerima file hasil export list/unit; komponen dari kolom Component.
 * Baris yang sudah ada (unit + komponen + type + tanggal) dilewati.
 */
import type { NextRequest } from 'next/server'
import ExcelJS from 'exceljs'
import { NextResponse } from 'next/server'

import {
  cellNumber,
  cellText,
  findHeaderColumn,
  INSPECTION_HEADER_ALIASES,
  isRowEmpty,
  parseRowDate,
  readSheetHeaders,
  resolveIdMod,
  resolveInspectionType,
  sameCalendarDate
} from '@/lib/condition/excel-import'
import { loadModelCommodities, resolveImportUnit } from '@/lib/condition/excel-import-db'
import { ensureEquipmentCache } from '@/lib/hour-meter/service'
import { createInspectionRecord } from '@/lib/inspection/service'
import { prisma } from '@/lib/prisma'
import { inspectionCreateSchema } from '@/lib/validations/inspection'
import { requirePermissionOrForbidden, requireSession } from '@/lib/utils/api-auth'

const MAX_FILE_SIZE = (Number(process.env.MAX_UPLOAD_SIZE_MB) || 10) * 1024 * 1024

export async function POST(request: NextRequest) {
  const session = await requireSession(request)
  if (session instanceof NextResponse) return session

  const forbidden = requirePermissionOrForbidden(session, 'inspections.create')
  if (forbidden) return forbidden

  const formData = await request.formData()
  const file = formData.get('file')
  const fleetUnitIdRaw = formData.get('fleetUnitId') ?? formData.get('fleetEquipmentId')
  const defaultType = typeof formData.get('type') === 'string' ? String(formData.get('type')) : null

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'File is required' }, { status: 400 })
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: 'File too large' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)

  const sheet = workbook.worksheets[0]
  if (!sheet) {
    return NextResponse.json({ error: 'Worksheet not found' }, { status: 400 })
  }

  const headers = readSheetHeaders(sheet)
  const insDateColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.insDate)
  if (insDateColumn < 0) {
    return NextResponse.json({ error: 'Missing inspection date column' }, { status: 400 })
  }

  const defaultFleetId = fleetUnitIdRaw ? Number(fleetUnitIdRaw) : null
  const unitNoColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.unitNo)
  const fleetIdColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.fleetUnitId)
  const idModColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.idMod)
  const componentColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.component)
  if (componentColumn < 0 && idModColumn < 0) {
    return NextResponse.json({ error: 'Missing Component column' }, { status: 400 })
  }
  const typeColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.type)
  const hmColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.insHm)
  const ratingColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.rating)
  const woColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.woNo)
  const commodCache = new Map<number, Awaited<ReturnType<typeof loadModelCommodities>>>()

  let imported = 0
  let skipped = 0
  const errors: string[] = []

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber)
    if (isRowEmpty(row, headers)) continue

    const parsedDate = parseRowDate(row, insDateColumn)
    if (!parsedDate.ok) {
      errors.push(`Row ${rowNumber}: ${parsedDate.message}`)
      continue
    }

    const fleetUnitId = await resolveImportUnit(session, row, unitNoColumn, fleetIdColumn, defaultFleetId)
    if (!fleetUnitId) {
      errors.push(`Row ${rowNumber}: equipment not resolved`)
      continue
    }

    let equipment
    try {
      equipment = await ensureEquipmentCache(fleetUnitId, session)
    } catch (error) {
      errors.push(`Row ${rowNumber}: ${error instanceof Error ? error.message : 'equipment not resolved'}`)
      continue
    }

    if (!commodCache.has(equipment.fleetModelId)) {
      commodCache.set(equipment.fleetModelId, await loadModelCommodities(equipment.fleetModelId))
    }

    const resolved = resolveIdMod(
      commodCache.get(equipment.fleetModelId) ?? [],
      idModColumn > 0 ? cellNumber(row, idModColumn) : null,
      componentColumn > 0 ? cellText(row, componentColumn) : ''
    )
    if ('error' in resolved) {
      errors.push(`Row ${rowNumber}: ${resolved.error}`)
      continue
    }

    const type = resolveInspectionType(typeColumn > 0 ? cellText(row, typeColumn) : '', defaultType)
    if (!type) {
      errors.push(`Row ${rowNumber}: missing inspection type`)
      continue
    }

    const rating = ratingColumn > 0 ? cellText(row, ratingColumn).toUpperCase() : ''

    const payload = {
      fleetUnitId,
      idMod: resolved.idMod,
      type,
      insDate: parsedDate.date,
      insHm: hmColumn > 0 ? cellNumber(row, hmColumn) : null,
      rating,
      woNo: woColumn > 0 ? cellText(row, woColumn) : null
    }

    const parsed = inspectionCreateSchema.safeParse(payload)
    if (!parsed.success) {
      errors.push(`Row ${rowNumber}: invalid data`)
      continue
    }

    const existingRows = await prisma.inspection.findMany({
      where: {
        deletedAt: null,
        fleetUnitId,
        idMod: resolved.idMod,
        type: parsed.data.type
      },
      select: { insDate: true }
    })

    if (existingRows.some(existing => sameCalendarDate(existing.insDate, parsed.data.insDate))) {
      skipped += 1
      continue
    }

    try {
      await createInspectionRecord(session, parsed.data, Number(session.user.id) || undefined)
      imported += 1
    } catch (error) {
      errors.push(`Row ${rowNumber}: ${error instanceof Error ? error.message : 'failed'}`)
    }
  }

  if (imported === 0 && skipped === 0) {
    return NextResponse.json({ error: 'No valid rows imported', details: errors }, { status: 400 })
  }

  return NextResponse.json({ imported, skipped, errors })
}
