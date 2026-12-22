/**
 * Helper import Excel SOS/Inspection: header export, nilai sel, dan resolusi komponen.
 */
import type ExcelJS from 'exceljs'

import { INSPECTION_TYPES } from '@/lib/inspection/types'
import { SOS_FIELD_GROUPS } from '@/lib/sos/field-groups'
import { parseConditionExcelDate } from '@/lib/utils/excel-import-date'
import { toIsoDateOnly } from '@/lib/utils/date-only'

export type ExcelHeader = {
  colNumber: number
  key: string
}

export type CommodLookup = {
  idMod: number
  name: string
}

/** Rapikan header export/template: "WO No." jadi "wo no". */
export function normalizeExcelHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[._]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function unwrapExcelCell(value: unknown): unknown {
  if (value === null || value === undefined) return value
  if (value instanceof Date) return value
  if (typeof value !== 'object') return value

  const obj = value as {
    result?: unknown
    text?: unknown
    richText?: Array<{ text?: string }>
    hyperlink?: unknown
  }

  if ('result' in obj) return unwrapExcelCell(obj.result)
  if (Array.isArray(obj.richText)) return obj.richText.map(part => part.text ?? '').join('')
  if (typeof obj.text === 'string') return obj.text

  return value
}

export function readSheetHeaders(sheet: ExcelJS.Worksheet): ExcelHeader[] {
  const headers: ExcelHeader[] = []

  sheet.getRow(1).eachCell((cell, colNumber) => {
    const raw = unwrapExcelCell(cell.value)
    if (raw === null || raw === undefined || String(raw).trim() === '') return

    headers.push({ colNumber, key: normalizeExcelHeader(String(raw)) })
  })

  return headers
}

export function findHeaderColumn(headers: ExcelHeader[], aliases: readonly string[]): number {
  const normalized = aliases.map(alias => normalizeExcelHeader(alias))

  return headers.find(header => normalized.includes(header.key))?.colNumber ?? -1
}

export function getCell(row: ExcelJS.Row, colNumber: number) {
  if (colNumber < 1) return null

  return row.getCell(colNumber)
}

export function cellText(row: ExcelJS.Row, colNumber: number): string {
  const cell = getCell(row, colNumber)
  if (!cell) return ''

  const raw = unwrapExcelCell(cell.value)
  if (raw === null || raw === undefined) return ''

  return String(raw).trim()
}

export function cellNumber(row: ExcelJS.Row, colNumber: number): number | null {
  const raw = unwrapExcelCell(getCell(row, colNumber)?.value)
  if (raw === null || raw === undefined || raw === '') return null

  const value = typeof raw === 'number' ? raw : Number(String(raw).trim())

  return Number.isFinite(value) ? value : null
}

export function parseBooleanCell(value: unknown): boolean {
  if (value === null || value === undefined || value === '') return false
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0

  return ['1', 'true', 'yes', 'y'].includes(String(value).trim().toLowerCase())
}

export function isRowEmpty(row: ExcelJS.Row, headers: ExcelHeader[]): boolean {
  return headers.every(header => cellText(row, header.colNumber) === '')
}

export function parseRowDate(row: ExcelJS.Row, colNumber: number) {
  const cell = getCell(row, colNumber)
  if (!cell) return { ok: false as const, message: 'Date is required' }

  return parseConditionExcelDate(unwrapExcelCell(cell.value), cell.text)
}

/** Cocokkan nama komponen pada model unit. File lama yang masih punya id_mod tetap diterima. Nama di-trim karena master bisa berisi spasi. */
export function resolveIdMod(
  commodities: CommodLookup[],
  idModRaw: number | null,
  componentName: string
): { idMod: number } | { error: string } {
  const name = componentName.trim().toLowerCase()
  if (name) {
    const matches = commodities.filter(item => item.name.toLowerCase() === name)
    if (matches.length === 1) return { idMod: matches[0].idMod }
    if (matches.length > 1) return { error: `component "${componentName}" is ambiguous` }

    return { error: `component "${componentName}" not found on this unit model` }
  }

  if (idModRaw) {
    const match = commodities.find(item => item.idMod === idModRaw)
    if (!match) return { error: `id_mod ${idModRaw} is not on this unit model` }

    return { idMod: match.idMod }
  }

  return { error: 'missing component' }
}

export function resolveInspectionType(value: string, fallback?: string | null): string | null {
  const text = value.trim()
  if (!text) return fallback?.trim() || null

  const upper = text.toUpperCase()
  const byCode = INSPECTION_TYPES.find(item => item.code === upper)
  if (byCode) return byCode.code

  const lower = text.toLowerCase()

  const byLabel = INSPECTION_TYPES.find(
    item => item.label.toLowerCase() === lower || item.slug === lower
  )

  return byLabel?.code ?? null
}

export function sameCalendarDate(left: Date | string | null | undefined, right: Date | string | null | undefined) {
  return toIsoDateOnly(left) === toIsoDateOnly(right)
}

const SOS_HEADER_ALIASES: Record<string, string[]> = {
  sampleDate: ['sample date', 'sample_date', 'date', 'tanggal'],
  idMod: ['id mod', 'id_mod', 'model component id'],
  unitNo: ['unit no', 'unit_no', 'unit'],
  fleetUnitId: ['fleet unit id', 'fleet equipment id', 'fleet id', 'id unit'],
  component: ['component', 'comp desc', 'component name'],
  evalCode: ['evaluation code', 'eval code', 'eval_code', 'eval'],
  woNo: ['wo no', 'wo_no', 'wo', 'work order'],
  labNo: ['lab no', 'lab_no'],
  oilChange: ['oil change', 'oil_change']
}

for (const group of SOS_FIELD_GROUPS) {
  for (const field of group.fields) {
    if (!SOS_HEADER_ALIASES[field.name]) SOS_HEADER_ALIASES[field.name] = []
    SOS_HEADER_ALIASES[field.name].push(field.name, field.label)
  }
}

export function sosHeaderColumn(headers: ExcelHeader[], field: string): number {
  return findHeaderColumn(headers, SOS_HEADER_ALIASES[field] ?? [field])
}

export const INSPECTION_HEADER_ALIASES = {
  insDate: ['inspection date', 'ins date', 'ins_date', 'date', 'tanggal'],
  idMod: ['id mod', 'id_mod', 'model component id'],
  unitNo: ['unit no', 'unit_no', 'unit'],
  fleetUnitId: ['fleet unit id', 'fleet equipment id', 'fleet id', 'id unit'],
  component: ['component', 'comp desc', 'component name'],
  type: ['inspection type', 'type', 'jenis'],
  insHm: ['hour meter', 'hm', 'ins hm', 'ins_hm'],
  rating: ['rating', 'eval', 'evaluation'],
  woNo: ['wo no', 'wo_no', 'wo', 'work order']
} as const
