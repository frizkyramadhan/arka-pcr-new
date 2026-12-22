/**
 * Parser tanggal Excel untuk import SOS/Inspection.
 * Menerima Date/serial Excel, ISO, angka locale, dan nama bulan (contoh: 11 Jan 2025).
 */

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  januari: 1,
  feb: 2,
  february: 2,
  februari: 2,
  mar: 3,
  march: 3,
  maret: 3,
  apr: 4,
  april: 4,
  may: 5,
  mei: 5,
  jun: 6,
  june: 6,
  juni: 6,
  jul: 7,
  july: 7,
  juli: 7,
  aug: 8,
  august: 8,
  agu: 8,
  agustus: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  okt: 10,
  oktober: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
  des: 12,
  desember: 12
}

export type ConditionExcelDateResult = { ok: true; date: Date } | { ok: false; message: string }

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false

  const date = new Date(Date.UTC(year, month - 1, day))

  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/** UTC midnight — Prisma `@db.Date` menyimpan bagian tanggal UTC, bukan local midnight. */
function utcDateFromParts(year: number, month: number, day: number): Date | null {
  if (!isValidCalendarDate(year, month, day)) return null

  return new Date(Date.UTC(year, month - 1, day))
}

function expandYear(year: number): number {
  if (year >= 100) return year

  return year >= 70 ? 1900 + year : 2000 + year
}

function monthFromName(value: string): number | null {
  return MONTHS[value.trim().toLowerCase()] ?? null
}

function parseIsoLike(text: string): Date | null {
  const match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/)
  if (!match) return null

  return utcDateFromParts(Number(match[1]), Number(match[2]), Number(match[3]))
}

function parseDelimitedNumeric(text: string): Date | null {
  const match = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?:[ T].*)?$/)
  if (!match) return null

  const first = Number(match[1])
  const second = Number(match[2])
  const year = expandYear(Number(match[3]))
  const candidates: Array<{ month: number; day: number; preferDdMm: boolean }> = []

  if (first <= 12) candidates.push({ month: first, day: second, preferDdMm: false })
  if (second <= 12) candidates.push({ month: second, day: first, preferDdMm: true })

  const valid = candidates.filter(candidate => isValidCalendarDate(year, candidate.month, candidate.day))
  if (valid.length === 0) return null

  // Tanggal ambigu (01/02/2026) memakai dd/mm/yyyy, locale Indonesia.
  const preferred = valid.find(candidate => candidate.preferDdMm) ?? valid[0]

  return utcDateFromParts(year, preferred.month, preferred.day)
}

function parseMonthNameDate(text: string): Date | null {
  const dayMonthYear = text.match(/^(\d{1,2})[\s./-]+([A-Za-z]+)[\s./,-]+(\d{2}|\d{4})(?:[ T].*)?$/)
  if (dayMonthYear) {
    const month = monthFromName(dayMonthYear[2])
    if (!month) return null

    return utcDateFromParts(expandYear(Number(dayMonthYear[3])), month, Number(dayMonthYear[1]))
  }

  const monthDayYear = text.match(/^([A-Za-z]+)[\s./-]+(\d{1,2}),?[\s./-]+(\d{2}|\d{4})(?:[ T].*)?$/)
  if (monthDayYear) {
    const month = monthFromName(monthDayYear[1])
    if (!month) return null

    return utcDateFromParts(expandYear(Number(monthDayYear[3])), month, Number(monthDayYear[2]))
  }

  return null
}

function excelSerialToDate(serial: number): Date | null {
  if (!Number.isFinite(serial)) return null

  const excelEpoch = Date.UTC(1899, 11, 30)
  const utc = new Date(excelEpoch + serial * 86400000)
  if (Number.isNaN(utc.getTime())) return null

  return utcDateFromParts(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate())
}

function dateFromJsDate(value: Date): Date | null {
  if (Number.isNaN(value.getTime())) return null

  return utcDateFromParts(value.getFullYear(), value.getMonth() + 1, value.getDate())
}

function parseDateText(text: string): Date | null {
  const trimmed = text.trim()
  if (!trimmed) return null

  return parseIsoLike(trimmed) ?? parseMonthNameDate(trimmed) ?? parseDelimitedNumeric(trimmed)
}

function looksLikeDateText(text: string): boolean {
  const trimmed = text.trim()

  return (
    /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(trimmed) ||
    /^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.test(trimmed) ||
    /^\d{1,2}[\s./-]+[A-Za-z]+/.test(trimmed) ||
    /^[A-Za-z]+[\s./-]+\d{1,2}/.test(trimmed)
  )
}

/**
 * Parse tanggal dari nilai sel Excel dan teks tampilannya.
 * Teks yang dikenali dipakai lebih dulu supaya format locale tidak bergeser.
 */
export function parseConditionExcelDate(value: unknown, formattedText?: string | null): ConditionExcelDateResult {
  const text = formattedText?.trim() ?? ''

  if (text && looksLikeDateText(text)) {
    const fromText = parseDateText(text)
    if (fromText) return { ok: true, date: fromText }
  }

  if (value instanceof Date) {
    const date = dateFromJsDate(value)
    if (!date) return { ok: false, message: 'Invalid Excel date value' }

    return { ok: true, date }
  }

  if (typeof value === 'number') {
    const date = excelSerialToDate(value)
    if (!date) return { ok: false, message: 'Invalid Excel date serial' }

    return { ok: true, date }
  }

  if (value === null || value === undefined || value === '') {
    if (text) {
      const fromText = parseDateText(text)
      if (fromText) return { ok: true, date: fromText }
    }

    return { ok: false, message: 'Date is required' }
  }

  const fromValue = parseDateText(String(value))
  if (fromValue) return { ok: true, date: fromValue }

  return { ok: false, message: `Unrecognized date "${String(value)}"` }
}
