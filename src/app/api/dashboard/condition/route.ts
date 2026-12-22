/** GET /api/dashboard/condition — dashboard SOS, inspection, dan snapshot condition. */
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { loadConditionDashboard } from '@/lib/condition/dashboard-db'
import { requireAnyPermissionOrForbidden, requireSession } from '@/lib/utils/api-auth'

const CONDITION_DASHBOARD_PERMISSIONS = ['sos.access', 'inspections.access', 'reports.access', 'units.access']

export async function GET(request: NextRequest) {
  const session = await requireSession(request)
  if (session instanceof NextResponse) return session

  const forbidden = requireAnyPermissionOrForbidden(session, CONDITION_DASHBOARD_PERMISSIONS)
  if (forbidden) return forbidden

  const { searchParams } = request.nextUrl

  const data = await loadConditionDashboard(session, {
    projectCode: searchParams.get('projectCode') || searchParams.get('projectId') || undefined,
    period: searchParams.get('period') || undefined,
    mode: searchParams.get('mode') || searchParams.get('view') || undefined
  })

  return NextResponse.json(data)
}
