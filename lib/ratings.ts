export type SosRating = 'A' | 'B' | 'C' | 'X'

export const SOS_EVAL_OPTIONS = ['A', 'B', 'C', 'D', 'X', 'Normal', 'Attention', 'Urgent'] as const

export type SosEvalCode = (typeof SOS_EVAL_OPTIONS)[number]

export const RATING_EXCEL_COLOR: Record<SosRating, string> = {
  A: 'FF28C76F',
  B: 'FFFF9F43',
  C: 'FFEA5455',
  X: 'FF7367F0'
}

const EVAL_STORAGE_ALIASES: Record<string, SosEvalCode> = {
  a: 'A',
  b: 'B',
  c: 'C',
  d: 'D',
  x: 'X',
  normal: 'Normal',
  attention: 'Attention',
  urgent: 'Urgent'
}

const EVAL_TO_SEVERITY_RATING: Record<SosEvalCode, SosRating> = {
  A: 'A',
  B: 'B',
  C: 'C',
  D: 'C',
  X: 'X',
  Normal: 'A',
  Attention: 'B',
  Urgent: 'C'
}

/** Canonical eval code for DB storage (varchar 25). */
export function normalizeEvalCodeForStorage(value: string | null | undefined): SosEvalCode | null {
  if (!value) return null

  const trimmed = value.trim()
  const lower = trimmed.toLowerCase()
  const alias = EVAL_STORAGE_ALIASES[lower]
  if (alias) return alias

  // Import lama memotong eval_code ke 5 karakter: Norma, Atten, Urgen.
  // Cek ini sebelum huruf pertama, supaya "Atten" tidak jadi "A".
  if (lower.startsWith('norm')) return 'Normal'
  if (lower.startsWith('atten')) return 'Attention'
  if (lower.startsWith('urgen')) return 'Urgent'

  const first = trimmed.toUpperCase().charAt(0)
  if (first === 'A' || first === 'B' || first === 'C' || first === 'D' || first === 'X') {
    return first as SosEvalCode
  }

  return null
}

/** Label tab SOS: kode kanonik bila dikenali, selain itu teks asli supaya tidak hilang. */
export function displaySosEvalCode(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  if (!trimmed) return null

  return normalizeEvalCodeForStorage(trimmed) ?? trimmed
}

/** Map stored eval to A/B/C/X for condition severity & inspection-style chips. */
export function normalizeEvalCode(value: string | null | undefined): SosRating | null {
  const stored = normalizeEvalCodeForStorage(value)
  if (!stored) return null

  return EVAL_TO_SEVERITY_RATING[stored]
}

export function isValidEvalCode(value: string | null | undefined): boolean {
  return normalizeEvalCodeForStorage(value) !== null
}

/**
 * Satu huruf untuk kolom VARCHAR(1) seperti `pcr_forecast.rating_sos`.
 * Label panjang (Normal, Attention, Urgent) dipetakan ke A/B/C/X.
 */
export function toSingleLetterSosRating(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  if (!trimmed) return null
  if (trimmed.length === 1) return trimmed.toUpperCase()

  return normalizeEvalCode(trimmed) ?? trimmed.slice(0, 1).toUpperCase()
}
