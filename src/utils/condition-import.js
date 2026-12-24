/** Hasil dan error import SOS/Inspection — ringkasan toast plus daftar error lengkap. */
import arkaApi from 'src/utils/arka-api'

export function conditionImportMessage(data, noun) {
  const imported = data?.imported ?? 0
  const updated = data?.updated ?? 0
  const skipped = data?.skipped ?? 0
  const parts = []

  if (imported) parts.push(`Imported ${imported} ${noun}`)
  if (updated) parts.push(`updated ${updated} existing`)
  if (skipped) parts.push(`skipped ${skipped} existing`)

  if (!parts.length) return `Imported 0 ${noun}`

  return parts.join(', ')
}

/** Terima error terstruktur atau string lama "Row N: pesan". */
export function normalizeConditionImportErrors(payload) {
  const source =
    Array.isArray(payload?.errors) && payload.errors.length
      ? payload.errors
      : Array.isArray(payload?.details)
        ? payload.details
        : []

  return source.map((item, index) => {
    if (typeof item === 'string') {
      const match = item.match(/^Row (\d+):\s*(.*)$/)

      return {
        row: match ? Number(match[1]) : index + 1,
        column: 'row',
        value: null,
        message: match ? match[2] : item,
        unitNo: null,
        component: null,
        labNo: null,
        type: null
      }
    }

    return {
      row: item?.row ?? index + 1,
      column: item?.column || 'row',
      value: item?.value ?? null,
      message: item?.message || 'Import error',
      unitNo: item?.unitNo ?? null,
      component: item?.component ?? null,
      labNo: item?.labNo ?? null,
      type: item?.type ?? null
    }
  })
}

export function conditionImportResultFromPayload(payload, { failed = false, noun = 'record(s)' } = {}) {
  return {
    imported: payload?.imported ?? 0,
    updated: payload?.updated ?? 0,
    skipped: payload?.skipped ?? 0,
    errors: normalizeConditionImportErrors(payload),
    message: payload?.error ?? null,
    failed,
    noun
  }
}

/** Kirim file import; error lengkap dibuka di dialog, bukan hanya toast singkat. */
export async function submitConditionImport({ url, formData, noun, reload, showResult, toast }) {
  try {
    const { data } = await arkaApi.post(url, formData)
    const result = conditionImportResultFromPayload(data, { noun })

    if ((data.imported ?? 0) + (data.updated ?? 0) > 0) reload()

    if (result.errors.length) {
      showResult(result)

      return
    }

    toast.success(conditionImportMessage(data, noun))
  } catch (error) {
    const payload = error.response?.data ?? {}
    const result = conditionImportResultFromPayload(payload, { failed: true, noun })

    if (result.errors.length || result.message) {
      showResult({
        ...result,
        message: result.message || error.userMessage || 'Import failed'
      })

      return
    }

    toast.error(error.response?.data?.error ?? error.userMessage ?? 'Import failed')
  }
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value)

  return `"${text.replace(/"/g, '""')}"`
}

/** Unduh semua error import supaya daftar panjang tetap bisa dibaca di Excel. */
export function downloadConditionImportErrors(errors, filename = 'import-errors.csv') {
  const rows = [
    ['Row', 'Unit No', 'Component', 'Lab No', 'Type', 'Column', 'Value', 'Message'],
    ...(errors || []).map(item => [
      item.row,
      item.unitNo,
      item.component,
      item.labNo,
      item.type,
      item.column,
      item.value,
      item.message
    ])
  ]

  const blob = new Blob([rows.map(row => row.map(csvCell).join(',')).join('\n')], {
    type: 'text/csv;charset=utf-8;'
  })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.URL.revokeObjectURL(url)
}
