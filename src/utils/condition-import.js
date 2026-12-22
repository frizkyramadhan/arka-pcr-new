/** Pesan toast hasil import SOS/Inspection, termasuk baris yang sudah ada. */
export function conditionImportMessage(data, noun) {
  const imported = data?.imported ?? 0
  const skipped = data?.skipped ?? 0

  if (imported && skipped) return `Imported ${imported} ${noun}, skipped ${skipped} existing`
  if (skipped && !imported) return `Skipped ${skipped} existing ${noun}`

  return `Imported ${imported} ${noun}`
}
