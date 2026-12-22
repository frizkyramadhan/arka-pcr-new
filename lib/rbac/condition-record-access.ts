/**
 * Session guards for SOS and Inspection read/export APIs.
 */
import type { NextResponse } from 'next/server'
import type { Session } from 'next-auth'

import {
  INSPECTION_EXPORT_PERMISSIONS,
  INSPECTION_READ_PERMISSIONS,
  SOS_EXPORT_PERMISSIONS,
  SOS_READ_PERMISSIONS
} from '@/lib/rbac/condition-record-permissions'
import { requireAnyPermissionOrForbidden } from '@/lib/utils/api-auth'

export {
  INSPECTION_EXPORT_PERMISSIONS,
  INSPECTION_READ_PERMISSIONS,
  SOS_EXPORT_PERMISSIONS,
  SOS_READ_PERMISSIONS
}

export function requireSosRead(session: Session): NextResponse | null {
  return requireAnyPermissionOrForbidden(session, [...SOS_READ_PERMISSIONS])
}

export function requireSosExport(session: Session): NextResponse | null {
  return requireAnyPermissionOrForbidden(session, [...SOS_EXPORT_PERMISSIONS])
}

export function requireInspectionRead(session: Session): NextResponse | null {
  return requireAnyPermissionOrForbidden(session, [...INSPECTION_READ_PERMISSIONS])
}

export function requireInspectionExport(session: Session): NextResponse | null {
  return requireAnyPermissionOrForbidden(session, [...INSPECTION_EXPORT_PERMISSIONS])
}
