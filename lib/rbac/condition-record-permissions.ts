/**
 * Permission lists for SOS and Inspection records.
 * Condition menu uses *.access; Reports uses reports.access; unit pages use units.access.
 */

/** Siapa yang boleh membaca daftar/detail SOS. */
export const SOS_READ_PERMISSIONS = ['sos.access', 'reports.access', 'units.access'] as const

/** Siapa yang boleh export Excel SOS. */
export const SOS_EXPORT_PERMISSIONS = ['exports.sos', 'reports.access', 'units.access'] as const

/** Siapa yang boleh membaca daftar/detail inspection. */
export const INSPECTION_READ_PERMISSIONS = ['inspections.access', 'reports.access', 'units.access'] as const

/** Siapa yang boleh export Excel inspection. */
export const INSPECTION_EXPORT_PERMISSIONS = ['exports.inspections', 'reports.access', 'units.access'] as const
