/**
 * Angka dashboard Condition dari sample SOS, inspection, dan snapshot condition.
 * MTD = bulan terpilih. YTD = 1 Januari sampai akhir bulan itu, dipotong hari ini.
 * Snapshot condition tidak mengikuti periode: itu status komponen saat ini.
 */
import { INSPECTION_TYPES } from '@/lib/inspection/types'
import { displaySosEvalCode, normalizeEvalCodeForStorage } from '@/lib/ratings'
import { toIsoDateOnly } from '@/lib/utils/date-only'

export type ConditionPeriodMode = 'MTD' | 'YTD'

export type ConditionPeriodWindow = {
  mode: ConditionPeriodMode
  key: string
  year: number
  month: number
  start: string
  end: string
  previousStart: string
  previousEnd: string
  compareLabel: string
}

export type DashboardSosRow = {
  idSos: number
  fleetUnitId: number
  unitNo: string
  projectCode: string
  sampleDate: Date | string
  evalCode: string | null
  labNo: string | null
  compDesc: string | null
}

export type DashboardInspectionRow = {
  idIns: number
  fleetUnitId: number
  unitNo: string
  projectCode: string
  insDate: Date | string
  type: string
  rating: string | null
  compDesc: string | null
}

export type DashboardConditionRow = {
  idCondition: number
  fleetUnitId: number
  unitNo: string
  projectCode: string
  condition: string
  sosRating: string | null
  compDesc: string | null
}

export type NamedCount = { name: string; count: number }

const SOS_BUCKETS = ['Normal', 'Attention', 'Urgent', 'A', 'B', 'C', 'D', 'X'] as const

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function isoDate(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`
}

function monthEndDay(year: number, month: number) {
  return new Date(year, month, 0).getDate()
}

function currentMonthKey(now: Date) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
}

function todayIso(now: Date) {
  return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

function minIso(left: string, right: string) {
  return left < right ? left : right
}

/** MTD = tanggal 1 bulan terpilih. YTD = 1 Januari. Akhir periode tidak melewati hari ini. */
export function resolveConditionPeriod(
  period: string | undefined,
  mode: string | undefined,
  now: Date
): ConditionPeriodWindow {
  const resolvedMode: ConditionPeriodMode = mode === 'MTD' ? 'MTD' : 'YTD'
  const fallback = currentMonthKey(now)
  const key = /^\d{4}-\d{2}$/.test(period ?? '') ? period! : fallback
  let year = Number(key.slice(0, 4))
  let month = Number(key.slice(5, 7))
  const selected = `${year}-${pad(month)}`
  if (selected > fallback) {
    year = now.getFullYear()
    month = now.getMonth() + 1
  }

  const end = minIso(isoDate(year, month, monthEndDay(year, month)), todayIso(now))
  const start = resolvedMode === 'YTD' ? isoDate(year, 1, 1) : isoDate(year, month, 1)

  if (resolvedMode === 'YTD') {
    const previousYear = year - 1

    return {
      mode: resolvedMode,
      key: `${year}-${pad(month)}`,
      year,
      month,
      start,
      end,
      previousStart: isoDate(previousYear, 1, 1),
      previousEnd: isoDate(previousYear, month, monthEndDay(previousYear, month)),
      compareLabel: 'vs last year'
    }
  }

  const previous = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 }

  return {
    mode: resolvedMode,
    key: `${year}-${pad(month)}`,
    year,
    month,
    start,
    end,
    previousStart: isoDate(previous.year, previous.month, 1),
    previousEnd: isoDate(previous.year, previous.month, monthEndDay(previous.year, previous.month)),
    compareLabel: 'vs last month'
  }
}

export function sosEvalBucket(evalCode: string | null | undefined): string {
  return displaySosEvalCode(evalCode) ?? 'Unknown'
}

export function isSosUrgent(evalCode: string | null | undefined) {
  const stored = normalizeEvalCodeForStorage(evalCode)

  return stored === 'Urgent' || stored === 'C' || stored === 'D' || stored === 'X'
}

export function isSosAttention(evalCode: string | null | undefined) {
  return normalizeEvalCodeForStorage(evalCode) === 'Attention'
}

export function isInspectionCritical(rating: string | null | undefined) {
  const value = String(rating ?? '')
    .trim()
    .toUpperCase()

  return value === 'C' || value === 'X'
}

function inRange(value: Date | string, start: string, end: string) {
  const iso = toIsoDateOnly(value)
  if (!iso) return false

  return iso >= start && iso <= end
}

function countBy(rows: Array<{ name: string }>): NamedCount[] {
  const map = new Map<string, number>()
  for (const row of rows) map.set(row.name, (map.get(row.name) ?? 0) + 1)

  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
}

function monthKeys(start: string, end: string) {
  const keys: string[] = []
  let year = Number(start.slice(0, 4))
  let month = Number(start.slice(5, 7))
  const endKey = end.slice(0, 7)

  while (`${year}-${pad(month)}` <= endKey) {
    keys.push(`${year}-${pad(month)}`)
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }

  return keys
}

function dayKeys(start: string, end: string) {
  const keys: string[] = []
  const cursor = new Date(`${start}T00:00:00`)
  const last = new Date(`${end}T00:00:00`)
  while (cursor.getTime() <= last.getTime()) {
    keys.push(isoDate(cursor.getFullYear(), cursor.getMonth() + 1, cursor.getDate()))
    cursor.setDate(cursor.getDate() + 1)
  }

  return keys
}

function trendKey(value: Date | string, mode: ConditionPeriodMode) {
  const iso = toIsoDateOnly(value)
  if (!iso) return null

  return mode === 'YTD' ? iso.slice(0, 7) : iso
}

/** Susun KPI, tren, mix rating, dan daftar temuan dari baris yang sudah di-scope site. */
export function buildConditionDashboard(input: {
  period: ConditionPeriodWindow
  sos: DashboardSosRow[]
  inspections: DashboardInspectionRow[]
  previousSos: DashboardSosRow[]
  previousInspections: DashboardInspectionRow[]
  conditions: DashboardConditionRow[]
  latestSosDate: string | null
  latestInspectionDate: string | null
}) {
  const sos = input.sos.filter(row => inRange(row.sampleDate, input.period.start, input.period.end))
  const inspections = input.inspections.filter(row => inRange(row.insDate, input.period.start, input.period.end))

  const previousSos = input.previousSos.filter(row =>
    inRange(row.sampleDate, input.period.previousStart, input.period.previousEnd)
  )

  const previousInspections = input.previousInspections.filter(row =>
    inRange(row.insDate, input.period.previousStart, input.period.previousEnd)
  )

  const sosUrgent = sos.filter(row => isSosUrgent(row.evalCode)).length
  const sosAttention = sos.filter(row => isSosAttention(row.evalCode)).length
  const inspectionCritical = inspections.filter(row => isInspectionCritical(row.rating)).length
  const conditionCritical = input.conditions.filter(row => row.condition === 'CRITICAL').length
  const conditionAttention = input.conditions.filter(row => row.condition === 'ATTENTION').length
  const conditionNormal = input.conditions.filter(row => row.condition === 'NORMAL').length

  const trendKeys = input.period.mode === 'YTD' ? monthKeys(input.period.start, input.period.end) : dayKeys(input.period.start, input.period.end)
  const sosTrend = new Map(trendKeys.map(key => [key, 0]))
  const inspectionTrend = new Map(trendKeys.map(key => [key, 0]))
  for (const row of sos) {
    const key = trendKey(row.sampleDate, input.period.mode)
    if (key && sosTrend.has(key)) sosTrend.set(key, (sosTrend.get(key) ?? 0) + 1)
  }
  for (const row of inspections) {
    const key = trendKey(row.insDate, input.period.mode)
    if (key && inspectionTrend.has(key)) inspectionTrend.set(key, (inspectionTrend.get(key) ?? 0) + 1)
  }

  const sosMix = SOS_BUCKETS.map(name => ({
    name,
    count: sos.filter(row => sosEvalBucket(row.evalCode) === name).length
  })).filter(item => item.count > 0)

  const inspectionMix = ['A', 'B', 'C', 'X'].map(name => ({
    name,
    count: inspections.filter(row => String(row.rating ?? '').toUpperCase() === name).length
  })).filter(item => item.count > 0)

  const inspectionByType = INSPECTION_TYPES.map(type => ({
    name: type.label,
    count: inspections.filter(row => row.type === type.code).length
  })).filter(item => item.count > 0)

  const alertSos = [...sos]
    .filter(row => isSosUrgent(row.evalCode) || isSosAttention(row.evalCode))
    .sort((left, right) => String(toIsoDateOnly(right.sampleDate)).localeCompare(String(toIsoDateOnly(left.sampleDate))))
    .slice(0, 10)
    .map(row => ({
      id: row.idSos,
      date: toIsoDateOnly(row.sampleDate),
      site: row.projectCode,
      unitNo: row.unitNo,
      component: row.compDesc,
      evalCode: sosEvalBucket(row.evalCode),
      labNo: row.labNo
    }))

  const alertInspections = [...inspections]
    .filter(row => isInspectionCritical(row.rating))
    .sort((left, right) => String(toIsoDateOnly(right.insDate)).localeCompare(String(toIsoDateOnly(left.insDate))))
    .slice(0, 10)
    .map(row => ({
      id: row.idIns,
      date: toIsoDateOnly(row.insDate),
      site: row.projectCode,
      unitNo: row.unitNo,
      component: row.compDesc,
      type: INSPECTION_TYPES.find(item => item.code === row.type)?.label ?? row.type,
      rating: row.rating
    }))

  const criticalConditions = input.conditions
    .filter(row => row.condition === 'CRITICAL' || row.condition === 'ATTENTION')
    .sort((left, right) => {
      if (left.condition !== right.condition) return left.condition === 'CRITICAL' ? -1 : 1

      return left.unitNo.localeCompare(right.unitNo)
    })
    .slice(0, 20)
    .map(row => ({
      id: row.idCondition,
      site: row.projectCode,
      unitNo: row.unitNo,
      component: row.compDesc,
      condition: row.condition,
      sosRating: displaySosEvalCode(row.sosRating)
    }))

  return {
    period: input.period,
    latestSosDate: input.latestSosDate,
    latestInspectionDate: input.latestInspectionDate,
    kpis: {
      sosSamples: sos.length,
      sosUrgent,
      sosAttention,
      inspections: inspections.length,
      inspectionCritical,
      conditionCritical,
      conditionAttention,
      conditionNormal,
      conditionTotal: input.conditions.length,
      delta: {
        sosSamples: sos.length - previousSos.length,
        sosUrgent: sosUrgent - previousSos.filter(row => isSosUrgent(row.evalCode)).length,
        sosAttention: sosAttention - previousSos.filter(row => isSosAttention(row.evalCode)).length,
        inspections: inspections.length - previousInspections.length,
        inspectionCritical:
          inspectionCritical - previousInspections.filter(row => isInspectionCritical(row.rating)).length
      }
    },
    trend: trendKeys.map(key => ({
      key,
      sos: sosTrend.get(key) ?? 0,
      inspections: inspectionTrend.get(key) ?? 0
    })),
    sosMix,
    inspectionMix,
    inspectionByType,
    sosBySite: countBy(sos.map(row => ({ name: row.projectCode || '—' }))),
    conditionMix: [
      { name: 'NORMAL', count: conditionNormal },
      { name: 'ATTENTION', count: conditionAttention },
      { name: 'CRITICAL', count: conditionCritical }
    ].filter(item => item.count > 0),
    alertSos,
    alertInspections,
    criticalConditions
  }
}
