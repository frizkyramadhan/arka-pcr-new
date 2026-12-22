/**
 * Role template dan gate baca/export SOS serta Inspection untuk menu Condition.
 */
import { describe, expect, it } from 'vitest'

import {
  INSPECTION_EXPORT_PERMISSIONS,
  INSPECTION_READ_PERMISSIONS,
  SOS_EXPORT_PERMISSIONS,
  SOS_READ_PERMISSIONS
} from '@/lib/rbac/condition-record-permissions'
import { ROLE_TEMPLATES } from '@/lib/rbac/role-templates'
import { resolveRouteAccess } from '@/src/navigation/route-permissions'

const SOS_CRUD = ['sos.access', 'sos.create', 'sos.update', 'sos.delete', 'exports.sos'] as const
const INSPECTION_CRUD = [
  'inspections.access',
  'inspections.create',
  'inspections.update',
  'inspections.delete',
  'exports.inspections'
] as const

describe('condition SOS and inspection permissions', () => {
  it('gives plant foreman and superintendent full SOS and inspection access', () => {
    for (const roleName of ['plant_foreman', 'plant_superintendent']) {
      const role = ROLE_TEMPLATES.find(item => item.name === roleName)
      expect(role).toBeTruthy()

      for (const code of [...SOS_CRUD, ...INSPECTION_CRUD]) {
        expect(role?.permissionCodes).toContain(code)
      }
    }
  })

  it('keeps planner on reports without Condition menu CRUD', () => {
    const planner = ROLE_TEMPLATES.find(item => item.name === 'planner')
    expect(planner?.permissionCodes).toContain('reports.access')

    for (const code of [...SOS_CRUD, ...INSPECTION_CRUD]) {
      expect(planner?.permissionCodes).not.toContain(code)
    }
  })

  it('lets reports and unit pages keep reading SOS and inspection APIs', () => {
    expect(SOS_READ_PERMISSIONS).toEqual(['sos.access', 'reports.access', 'units.access'])
    expect(INSPECTION_READ_PERMISSIONS).toEqual(['inspections.access', 'reports.access', 'units.access'])
    expect(SOS_EXPORT_PERMISSIONS).toContain('exports.sos')
    expect(INSPECTION_EXPORT_PERMISSIONS).toContain('exports.inspections')
  })

  it('guards Condition routes separately from Reports', () => {
    expect(resolveRouteAccess('/sos')).toMatchObject({ permission: 'sos.access' })
    expect(resolveRouteAccess('/inspections')).toMatchObject({ permission: 'inspections.access' })
    expect(resolveRouteAccess('/reports/sos')).toMatchObject({ permission: 'reports.access' })
    expect(resolveRouteAccess('/reports/inspections')).toMatchObject({ permission: 'reports.access' })
    expect(resolveRouteAccess('/dashboards/condition')).toMatchObject({
      anyOf: ['sos.access', 'inspections.access', 'reports.access', 'units.access']
    })
  })
})
