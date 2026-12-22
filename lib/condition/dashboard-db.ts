/**
 * Membaca SOS, inspection, dan condition pada site user, lalu menyusun dashboard Condition.
 */
import type { Session } from 'next-auth'

import {
  buildConditionDashboard,
  resolveConditionPeriod,
  type DashboardConditionRow,
  type DashboardInspectionRow,
  type DashboardSosRow
} from '@/lib/condition/dashboard'
import { prisma } from '@/lib/prisma'
import { toIsoDateOnly } from '@/lib/utils/date-only'
import { resolveProjectFilter } from '@/lib/utils/project-scope'

function dateOnly(iso: string) {
  return new Date(`${iso}T00:00:00.000Z`)
}

function compDesc(row: { commod?: { comp?: { compDesc?: string | null } | null } | null }) {
  return row.commod?.comp?.compDesc?.trim() || null
}

export async function loadConditionDashboard(
  session: Session,
  query: { projectCode?: string; period?: string; mode?: string }
) {
  const where = resolveProjectFilter(session, query.projectCode)
  const period = resolveConditionPeriod(query.period, query.mode, new Date())
  const rangeStart = dateOnly(period.previousStart < period.start ? period.previousStart : period.start)
  const rangeEnd = dateOnly(period.end > period.previousEnd ? period.end : period.previousEnd)

  const [sosRows, inspectionRows, conditionRows, latestSos, latestInspection] = await Promise.all([
    prisma.sos.findMany({
      where: { deletedAt: null, ...where, sampleDate: { gte: rangeStart, lte: rangeEnd } },
      select: {
        idSos: true,
        fleetUnitId: true,
        unitNo: true,
        projectCode: true,
        sampleDate: true,
        evalCode: true,
        labNo: true,
        commod: { select: { comp: { select: { compDesc: true } } } }
      }
    }),
    prisma.inspection.findMany({
      where: { deletedAt: null, ...where, insDate: { gte: rangeStart, lte: rangeEnd } },
      select: {
        idIns: true,
        fleetUnitId: true,
        unitNo: true,
        projectCode: true,
        insDate: true,
        type: true,
        rating: true,
        commod: { select: { comp: { select: { compDesc: true } } } }
      }
    }),
    prisma.condition.findMany({
      where: { deletedAt: null, ...where },
      select: {
        idCondition: true,
        fleetUnitId: true,
        unitNo: true,
        projectCode: true,
        condition: true,
        sosRating: true,
        commod: { select: { comp: { select: { compDesc: true } } } }
      }
    }),
    prisma.sos.findFirst({
      where: { deletedAt: null, ...where },
      orderBy: { sampleDate: 'desc' },
      select: { sampleDate: true }
    }),
    prisma.inspection.findFirst({
      where: { deletedAt: null, ...where },
      orderBy: { insDate: 'desc' },
      select: { insDate: true }
    })
  ])

  const sos: DashboardSosRow[] = sosRows.map(row => ({
    idSos: row.idSos,
    fleetUnitId: row.fleetUnitId,
    unitNo: row.unitNo,
    projectCode: row.projectCode,
    sampleDate: row.sampleDate,
    evalCode: row.evalCode,
    labNo: row.labNo,
    compDesc: compDesc(row)
  }))

  const inspections: DashboardInspectionRow[] = inspectionRows.map(row => ({
    idIns: row.idIns,
    fleetUnitId: row.fleetUnitId,
    unitNo: row.unitNo,
    projectCode: row.projectCode,
    insDate: row.insDate,
    type: row.type,
    rating: row.rating,
    compDesc: compDesc(row)
  }))

  const conditions: DashboardConditionRow[] = conditionRows.map(row => ({
    idCondition: row.idCondition,
    fleetUnitId: row.fleetUnitId,
    unitNo: row.unitNo,
    projectCode: row.projectCode,
    condition: row.condition,
    sosRating: row.sosRating,
    compDesc: compDesc(row)
  }))

  return buildConditionDashboard({
    period,
    sos,
    inspections,
    previousSos: sos,
    previousInspections: inspections,
    conditions,
    latestSosDate: toIsoDateOnly(latestSos?.sampleDate),
    latestInspectionDate: toIsoDateOnly(latestInspection?.insDate)
  })
}
