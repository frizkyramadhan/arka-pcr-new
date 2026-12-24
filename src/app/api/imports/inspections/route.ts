/**
 * Import Excel Inspection — menerima file hasil export list/unit; komponen dari kolom Component.
 * Duplikat: unit + komponen + type + tanggal. Baris itu diisi ulang dari Hour Meter, Rating, dan WO.
 * Setiap baris gagal dikembalikan lengkap: baris, kolom, nilai, unit, komponen, dan pesan.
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
import {
  conditionImportError,
  conditionImportErrorsFromZod,
  inspectionImportColumnLabel,
  invalidWoNoImportError,
  unresolvedUnitImportError,
  type ConditionImportError,
  type ConditionImportRowContext
} from '@/lib/condition/import-errors'
import { isSameInspectionImportIdentity, mergeInspectionImportRow } from '@/lib/condition/import-merge'
import { ensureEquipmentCache } from '@/lib/hour-meter/service'
import { createInspectionRecord, updateInspectionRecord } from '@/lib/inspection/service'
import { prisma } from '@/lib/prisma'
import { inspectionCreateSchema, type InspectionUpdateInput } from '@/lib/validations/inspection'
import { hasPermission, requirePermissionOrForbidden, requireSession } from '@/lib/utils/api-auth'

const MAX_FILE_SIZE = (Number(process.env.MAX_UPLOAD_SIZE_MB) || 10) * 1024 * 1024

function fileError(message: string, column = 'file') {
  return NextResponse.json(
    {
      error: message,
      errors: [conditionImportError(0, column, null, message)]
    },
    { status: 400 }
  )
}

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
    return fileError('File is required')
  }

  if (file.size > MAX_FILE_SIZE) {
    return fileError('File too large')
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(buffer)
  } catch {
    return fileError('Excel file could not be read. Use a .xlsx file.')
  }

  const sheet = workbook.worksheets[0]
  if (!sheet) {
    return fileError('Worksheet not found', 'worksheet')
  }

  const headers = readSheetHeaders(sheet)
  const insDateColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.insDate)
  if (insDateColumn < 0) {
    return fileError('Missing inspection date column', 'Inspection Date')
  }

  const defaultFleetId = fleetUnitIdRaw ? Number(fleetUnitIdRaw) : null
  const unitNoColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.unitNo)
  const fleetIdColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.fleetUnitId)
  const idModColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.idMod)
  const componentColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.component)
  if (componentColumn < 0 && idModColumn < 0) {
    return fileError('Missing Component column', 'Component')
  }
  const typeColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.type)
  const hmColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.insHm)
  const ratingColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.rating)
  const woColumn = findHeaderColumn(headers, INSPECTION_HEADER_ALIASES.woNo)
  const commodCache = new Map<number, Awaited<ReturnType<typeof loadModelCommodities>>>()

  let imported = 0
  let updated = 0
  let skipped = 0
  const canUpdate = hasPermission(session, 'inspections.update')
  const errors: ConditionImportError[] = []

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber)
    if (isRowEmpty(row, headers)) continue

    const unitNo = unitNoColumn > 0 ? cellText(row, unitNoColumn) : ''
    const fleetIdText = fleetIdColumn > 0 ? cellText(row, fleetIdColumn) : ''
    const componentName = componentColumn > 0 ? cellText(row, componentColumn) : ''
    const typeText = typeColumn > 0 ? cellText(row, typeColumn) : ''

    const context: ConditionImportRowContext = {
      unitNo: unitNo || null,
      component: componentName || null,
      type: typeText || defaultType || null
    }

    const rowErrors: ConditionImportError[] = []
    const parsedDate = parseRowDate(row, insDateColumn)
    if (!parsedDate.ok) {
      rowErrors.push(
        conditionImportError(rowNumber, 'Inspection Date', cellText(row, insDateColumn), parsedDate.message, context)
      )
    }

    const fleetUnitId = await resolveImportUnit(session, row, unitNoColumn, fleetIdColumn, defaultFleetId)
    let resolvedIdMod: number | null = null
    if (!fleetUnitId) {
      rowErrors.push(unresolvedUnitImportError(rowNumber, unitNo, fleetIdText, context))
    } else {
      try {
        const equipment = await ensureEquipmentCache(fleetUnitId, session)
        if (!equipment) {
          rowErrors.push(unresolvedUnitImportError(rowNumber, unitNo, fleetIdText || String(fleetUnitId), context))
        } else {
          if (!context.unitNo) context.unitNo = equipment.unitNo ?? null

          if (!commodCache.has(equipment.fleetModelId)) {
            commodCache.set(equipment.fleetModelId, await loadModelCommodities(equipment.fleetModelId))
          }

          const resolved = resolveIdMod(
            commodCache.get(equipment.fleetModelId) ?? [],
            idModColumn > 0 ? cellNumber(row, idModColumn) : null,
            componentName
          )
          if ('error' in resolved) {
            rowErrors.push(
              conditionImportError(
                rowNumber,
                componentName ? 'Component' : 'id_mod',
                componentName || (idModColumn > 0 ? cellText(row, idModColumn) : ''),
                resolved.error,
                context
              )
            )
          } else {
            resolvedIdMod = resolved.idMod
          }
        }
      } catch (error) {
        rowErrors.push(
          conditionImportError(
            rowNumber,
            'Unit No',
            unitNo || fleetIdText || fleetUnitId,
            error instanceof Error ? error.message : 'equipment not resolved',
            context
          )
        )
      }
    }

    const type = resolveInspectionType(typeText, defaultType)
    if (!type) {
      rowErrors.push(
        conditionImportError(
          rowNumber,
          'Inspection Type',
          typeText || defaultType,
          typeText ? `Inspection type "${typeText}" is not recognized` : 'Inspection type is required',
          context
        )
      )
    }

    const hmRaw = hmColumn > 0 ? cellText(row, hmColumn) : ''
    let insHm: number | null = null
    if (hmColumn > 0 && hmRaw !== '') {
      insHm = cellNumber(row, hmColumn)
      if (insHm === null) {
        rowErrors.push(conditionImportError(rowNumber, 'Hour Meter', hmRaw, 'Hour Meter must be a number', context))
      }
    }

    const ratingRaw = ratingColumn > 0 ? cellText(row, ratingColumn) : ''
    const rating = ratingRaw.toUpperCase()
    if (!rating) {
      rowErrors.push(conditionImportError(rowNumber, 'Rating', ratingRaw, 'Rating is required', context))
    } else if (!['A', 'B', 'C', 'X'].includes(rating)) {
      rowErrors.push(
        conditionImportError(rowNumber, 'Rating', ratingRaw, 'Rating must be A, B, C, or X', context)
      )
    }

    const woRaw = woColumn > 0 ? cellText(row, woColumn) : ''
    const woError = invalidWoNoImportError(rowNumber, woRaw, context)
    if (woError) rowErrors.push(woError)

    if (rowErrors.length) {
      errors.push(...rowErrors)
      continue
    }

    const payload = {
      fleetUnitId,
      idMod: resolvedIdMod,
      type,
      insDate: parsedDate.ok ? parsedDate.date : null,
      insHm,
      rating,
      woNo: woRaw || null
    }

    const parsed = inspectionCreateSchema.safeParse(payload)
    if (!parsed.success) {
      errors.push(
        ...conditionImportErrorsFromZod(rowNumber, payload, parsed.error, inspectionImportColumnLabel, context)
      )
      continue
    }

    const existingRows = await prisma.inspection.findMany({
      where: {
        deletedAt: null,
        fleetUnitId: parsed.data.fleetUnitId,
        idMod: parsed.data.idMod,
        type: parsed.data.type
      }
    })

    const existing = existingRows.find(existingRow =>
      isSameInspectionImportIdentity(existingRow, parsed.data, sameCalendarDate)
    )

    if (existing) {
      if (!canUpdate) {
        skipped += 1
        continue
      }

      const patch = mergeInspectionImportRow(existing, parsed.data)
      if (!patch) {
        skipped += 1
        continue
      }

      try {
        await updateInspectionRecord(session, existing.idIns, patch as InspectionUpdateInput)
        updated += 1
      } catch (error) {
        errors.push(
          conditionImportError(
            rowNumber,
            'row',
            type,
            error instanceof Error ? error.message : 'failed to update existing inspection record',
            context
          )
        )
      }
      continue
    }

    try {
      await createInspectionRecord(session, parsed.data, Number(session.user.id) || undefined)
      imported += 1
    } catch (error) {
      errors.push(
        conditionImportError(
          rowNumber,
          'row',
          type,
          error instanceof Error ? error.message : 'failed to create inspection record',
          context
        )
      )
    }
  }

  if (imported === 0 && updated === 0 && skipped === 0) {
    return NextResponse.json(
      { error: 'No valid rows imported', imported, updated, skipped, errors, details: errors },
      { status: 400 }
    )
  }

  return NextResponse.json({ imported, updated, skipped, errors })
}
