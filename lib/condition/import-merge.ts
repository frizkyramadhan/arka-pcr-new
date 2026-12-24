/**
 * Gabungkan baris Excel ke record SOS/Inspection yang sudah ada.
 * Duplikat dikenali dari beberapa kolom identitas; kolom lain diisi dari file bila selnya terisi.
 */
import { SOS_DECIMAL_FIELDS, SOS_FIELD_GROUPS } from '@/lib/sos/field-groups'
import { normalizeEvalCodeForStorage } from '@/lib/ratings'

const SOS_IMPORT_FIELDS = [
  ...SOS_FIELD_GROUPS.flatMap(group => group.fields.map(field => field.name)).filter(name => name !== 'sampleDate'),
  'woNo'
]

function textOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null
  const text = String(value).trim()

  return text === '' ? null : text
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null

  // Prisma Decimal tidak selalu lolos Number() langsung.
  const raw = typeof value === 'object' && value !== null && 'toString' in value ? value.toString() : value
  const number = Number(raw)

  return Number.isFinite(number) ? number : null
}

function sameText(left: unknown, right: unknown): boolean {
  return textOrNull(left) === textOrNull(right)
}

function sameNumber(left: unknown, right: unknown): boolean {
  return numberOrNull(left) === numberOrNull(right)
}

function sameEval(left: unknown, right: unknown): boolean {
  const leftText = textOrNull(left)
  const rightText = textOrNull(right)
  if (!leftText && !rightText) return true

  return (normalizeEvalCodeForStorage(leftText) ?? leftText) === (normalizeEvalCodeForStorage(rightText) ?? rightText)
}

function sameWo(left: unknown, right: unknown): boolean {
  const digits = (value: unknown) => {
    const text = textOrNull(value)
    if (!text) return null
    const onlyDigits = text.replace(/\D/g, '')

    return onlyDigits || text
  }

  return digits(left) === digits(right)
}

/** Record SOS yang sama: unit + komponen + tanggal sample + lab no. */
export function isSameSosImportIdentity(
  existing: { sampleDate: Date | string; labNo?: string | null },
  incoming: { sampleDate: Date | string; labNo?: string | null },
  sameDate: (left: Date | string, right: Date | string) => boolean
): boolean {
  const existingLab = textOrNull(existing.labNo)
  const incomingLab = textOrNull(incoming.labNo)

  return sameDate(existing.sampleDate, incoming.sampleDate) && existingLab === incomingLab
}

/** Record Inspection yang sama: unit + komponen + type + tanggal. */
export function isSameInspectionImportIdentity(
  existing: { insDate: Date | string; type?: string | null },
  incoming: { insDate: Date | string; type?: string | null },
  sameDate: (left: Date | string, right: Date | string) => boolean
): boolean {
  return sameDate(existing.insDate, incoming.insDate) && textOrNull(existing.type) === textOrNull(incoming.type)
}

/**
 * Isi kolom SOS dari file. Sel kosong tidak menghapus nilai yang sudah tersimpan.
 * Mengembalikan null bila tidak ada kolom yang berubah.
 */
export function mergeSosImportRow(
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>
): Record<string, unknown> | null {
  const merged: Record<string, unknown> = {}
  let changed = false

  for (const field of SOS_IMPORT_FIELDS) {
    const incomingValue = incoming[field]
    const hasIncoming = incomingValue !== undefined && incomingValue !== null && incomingValue !== ''
    const nextValue = hasIncoming ? incomingValue : existing[field]

    if (field === 'oilChange') {
      const nextBool = Boolean(nextValue)
      if (Boolean(existing[field]) !== nextBool) changed = true
      merged[field] = nextBool
      continue
    }

    if (SOS_DECIMAL_FIELDS.includes(field)) {
      if (!sameNumber(existing[field], nextValue)) changed = true
      merged[field] = numberOrNull(nextValue)
      continue
    }

    if (field === 'evalCode') {
      if (!sameEval(existing[field], nextValue)) changed = true
      merged[field] = textOrNull(nextValue)
      continue
    }

    if (field === 'woNo') {
      if (!sameWo(existing[field], nextValue)) changed = true
      merged[field] = textOrNull(nextValue)
      continue
    }

    if (!sameText(existing[field], nextValue)) changed = true
    merged[field] = textOrNull(nextValue)
  }

  return changed ? merged : null
}

/**
 * Isi Hour Meter, Rating, dan WO Inspection dari file.
 * Mengembalikan null bila ketiganya sudah sama.
 */
export function mergeInspectionImportRow(
  existing: { insHm?: unknown; rating?: unknown; woNo?: unknown },
  incoming: { insHm?: unknown; rating?: unknown; woNo?: unknown }
): { insHm: number | null; rating: string; woNo: string | null } | null {
  const insHm = incoming.insHm === undefined || incoming.insHm === null || incoming.insHm === ''
    ? numberOrNull(existing.insHm)
    : numberOrNull(incoming.insHm)
  const rating = textOrNull(incoming.rating) ?? textOrNull(existing.rating) ?? ''

  const woNo = incoming.woNo === undefined || incoming.woNo === null || incoming.woNo === ''
    ? textOrNull(existing.woNo)
    : textOrNull(incoming.woNo)

  const unchanged =
    sameNumber(existing.insHm, insHm) &&
    sameText(existing.rating, rating) &&
    sameWo(existing.woNo, woNo)

  if (unchanged) return null

  return { insHm, rating, woNo }
}
