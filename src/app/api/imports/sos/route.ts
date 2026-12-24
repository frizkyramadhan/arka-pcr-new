/**
 * Import Excel SOS — menerima file hasil export (kolom Component) dan template lama.
 * Duplikat: unit + komponen + tanggal sample + lab no. Baris itu diisi ulang dari kolom file.
 * Setiap baris gagal dikembalikan lengkap: baris, kolom, nilai, unit, komponen, lab no, dan pesan.
 */
import type { NextRequest } from 'next/server'
import ExcelJS from 'exceljs'
import { NextResponse } from 'next/server'

import {
  cellNumber,
  cellText,
  isRowEmpty,
  parseBooleanCell,
  parseRowDate,
  readSheetHeaders,
  resolveIdMod,
  sameCalendarDate,
  sosHeaderColumn,
  unwrapExcelCell
} from '@/lib/condition/excel-import'
import { loadModelCommodities, resolveImportUnit } from '@/lib/condition/excel-import-db'
import {
  conditionImportError,
  conditionImportErrorsFromZod,
  invalidWoNoImportError,
  sosImportColumnLabel,
  unresolvedUnitImportError,
  type ConditionImportError,
  type ConditionImportRowContext
} from '@/lib/condition/import-errors'
import { isSameSosImportIdentity, mergeSosImportRow } from '@/lib/condition/import-merge'
import { ensureEquipmentCache } from '@/lib/hour-meter/service'
import { prisma } from '@/lib/prisma'
import { isValidEvalCode } from '@/lib/ratings'
import { SOS_DECIMAL_FIELDS, SOS_FIELD_GROUPS } from '@/lib/sos/field-groups'
import { createSosRecord, updateSosRecord } from '@/lib/sos/service'
import { sosCreateSchema, type SosUpdateInput } from '@/lib/validations/sos'
import { hasPermission, requirePermissionOrForbidden, requireSession } from '@/lib/utils/api-auth'

const MAX_FILE_SIZE = (Number(process.env.MAX_UPLOAD_SIZE_MB) || 10) * 1024 * 1024

const SOS_TEXT_FIELDS = SOS_FIELD_GROUPS.flatMap(group =>
  group.fields.filter(field => field.type !== 'number' && field.type !== 'boolean').map(field => field.name)
)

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

  const forbidden = requirePermissionOrForbidden(session, 'sos.create')
  if (forbidden) return forbidden

  const formData = await request.formData()
  const file = formData.get('file')
  const fleetUnitIdRaw = formData.get('fleetUnitId') ?? formData.get('fleetEquipmentId')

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
  const sampleDateColumn = sosHeaderColumn(headers, 'sampleDate')
  if (sampleDateColumn < 0) {
    return fileError('Missing sample_date column', 'Sample Date')
  }

  const defaultFleetId = fleetUnitIdRaw ? Number(fleetUnitIdRaw) : null
  const unitNoColumn = sosHeaderColumn(headers, 'unitNo')
  const fleetIdColumn = sosHeaderColumn(headers, 'fleetUnitId')
  const idModColumn = sosHeaderColumn(headers, 'idMod')
  const componentColumn = sosHeaderColumn(headers, 'component')
  if (componentColumn < 0 && idModColumn < 0) {
    return fileError('Missing Component column', 'Component')
  }

  const labNoColumn = sosHeaderColumn(headers, 'labNo')
  const commodCache = new Map<number, Awaited<ReturnType<typeof loadModelCommodities>>>()

  let imported = 0
  let updated = 0
  let skipped = 0
  const canUpdate = hasPermission(session, 'sos.update')
  const errors: ConditionImportError[] = []

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber)
    if (isRowEmpty(row, headers)) continue

    const unitNo = unitNoColumn > 0 ? cellText(row, unitNoColumn) : ''
    const fleetIdText = fleetIdColumn > 0 ? cellText(row, fleetIdColumn) : ''
    const componentName = componentColumn > 0 ? cellText(row, componentColumn) : ''
    const labNoText = labNoColumn > 0 ? cellText(row, labNoColumn) : ''

    const context: ConditionImportRowContext = {
      unitNo: unitNo || null,
      component: componentName || null,
      labNo: labNoText || null
    }

    const rowErrors: ConditionImportError[] = []
    const parsedDate = parseRowDate(row, sampleDateColumn)
    if (!parsedDate.ok) {
      rowErrors.push(
        conditionImportError(rowNumber, 'Sample Date', cellText(row, sampleDateColumn), parsedDate.message, context)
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

    const payload: Record<string, unknown> = {
      fleetUnitId,
      idMod: resolvedIdMod,
      sampleDate: parsedDate.ok ? parsedDate.date : null
    }

    for (const field of [...SOS_TEXT_FIELDS, ...SOS_DECIMAL_FIELDS, 'oilChange', 'woNo']) {
      if (field === 'sampleDate') continue

      const column = sosHeaderColumn(headers, field)
      if (column < 0) continue

      const raw = unwrapExcelCell(row.getCell(column).value)
      if (raw === null || raw === undefined || raw === '') continue

      if (SOS_DECIMAL_FIELDS.includes(field)) {
        const number = cellNumber(row, column)
        if (number === null) {
          rowErrors.push(
            conditionImportError(
              rowNumber,
              sosImportColumnLabel(field),
              cellText(row, column) || raw,
              `${sosImportColumnLabel(field)} must be a number`,
              context
            )
          )
          continue
        }

        payload[field] = number
      } else if (field === 'oilChange') {
        payload[field] = parseBooleanCell(raw)
      } else {
        payload[field] = String(raw).trim()
      }
    }

    if (typeof payload.evalCode === 'string' && payload.evalCode && !isValidEvalCode(payload.evalCode)) {
      rowErrors.push(
        conditionImportError(
          rowNumber,
          'Evaluation Code',
          payload.evalCode,
          'Evaluation Code must be A, B, C, D, X, Normal, Attention, or Urgent',
          context
        )
      )
    }

    const woError = invalidWoNoImportError(rowNumber, payload.woNo, context)
    if (woError) rowErrors.push(woError)

    if (rowErrors.length) {
      errors.push(...rowErrors)
      continue
    }

    const parsed = sosCreateSchema.safeParse(payload)
    if (!parsed.success) {
      errors.push(...conditionImportErrorsFromZod(rowNumber, payload, parsed.error, sosImportColumnLabel, context))
      continue
    }

    const labNo = parsed.data.labNo?.trim() || null

    const existingRows = await prisma.sos.findMany({
      where: {
        deletedAt: null,
        fleetUnitId: parsed.data.fleetUnitId,
        idMod: parsed.data.idMod,
        ...(labNo ? { labNo } : { OR: [{ labNo: null }, { labNo: '' }] })
      }
    })

    const existing = existingRows.find(existingRow =>
      isSameSosImportIdentity(existingRow, parsed.data, sameCalendarDate)
    )

    if (existing) {
      if (!canUpdate) {
        skipped += 1
        continue
      }

      const patch = mergeSosImportRow(
        existing as unknown as Record<string, unknown>,
        parsed.data as Record<string, unknown>
      )
      if (!patch) {
        skipped += 1
        continue
      }

      try {
        await updateSosRecord(session, existing.idSos, patch as SosUpdateInput)
        updated += 1
      } catch (error) {
        errors.push(
          conditionImportError(
            rowNumber,
            'row',
            labNo,
            error instanceof Error ? error.message : 'failed to update existing SOS record',
            context
          )
        )
      }
      continue
    }

    try {
      await createSosRecord(session, parsed.data, Number(session.user.id) || undefined)
      imported += 1
    } catch (error) {
      errors.push(
        conditionImportError(
          rowNumber,
          'row',
          labNo,
          error instanceof Error ? error.message : 'failed to create SOS record',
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
