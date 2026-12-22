/**
 * Lookup unit dan komponen saat import Excel SOS/Inspection.
 */
import type ExcelJS from 'exceljs'
import type { Session } from 'next-auth'

import { cellNumber, cellText, type CommodLookup } from '@/lib/condition/excel-import'
import { resolveEquipmentByUnitNo } from '@/lib/hour-meter/service'
import { prisma } from '@/lib/prisma'

export async function resolveImportUnit(
  session: Session,
  row: ExcelJS.Row,
  unitNoColumn: number,
  fleetIdColumn: number,
  defaultFleetUnitId: number | null
) {
  if (fleetIdColumn > 0) {
    const fleetId = cellNumber(row, fleetIdColumn)
    if (fleetId) return fleetId
  }

  if (unitNoColumn > 0) {
    const unitNo = cellText(row, unitNoColumn)
    if (unitNo) {
      const equipment = await resolveEquipmentByUnitNo(session, unitNo)

      return equipment?.fleetUnitId ?? null
    }
  }

  return defaultFleetUnitId
}

export async function loadModelCommodities(fleetModelId: number): Promise<CommodLookup[]> {
  const rows = await prisma.commod.findMany({
    where: { fleetModelId },
    include: { comp: true }
  })

  return rows.map(row => ({
    idMod: row.idMod,
    name: (row.comp?.compDesc ?? '').trim()
  }))
}
