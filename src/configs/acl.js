import { AbilityBuilder, Ability } from '@casl/ability'

import { isAclEnabled } from 'src/configs/acl-env'
import { CANNIBAL_APPROVE_PERMISSIONS, FORECAST_APPROVE_PERMISSIONS } from 'src/utils/approval-registry'

export const AppAbility = Ability

const FORECAST_APPROVE_PERMISSIONS_LIST = FORECAST_APPROVE_PERMISSIONS
const CANNIBAL_APPROVE_PERMISSIONS_LIST = CANNIBAL_APPROVE_PERMISSIONS

function hasAnyCode(permissions, codes) {
  return codes.some(code => permissions.includes(code))
}

/** Build CASL ability from session permission codes (nav + legacy Can components). */
export const buildAbilityFromPermissions = (permissions = []) => {
  const { can, rules } = new AbilityBuilder(AppAbility)
  const perms = Array.isArray(permissions) ? permissions : []

  if (!isAclEnabled() || perms.includes('system.admin')) {
    can('manage', 'all')
  } else {
    const grant = (code, action, subject) => {
      if (perms.includes(code)) can(action, subject)
    }

    // System menu: the group needs `system.access`; each page also needs its own read permission
    grant('system.access', 'read', 'system')
    grant('users.read', 'read', 'users')
    grant('roles.read', 'read', 'roles')
    grant('permissions.read', 'read', 'permissions')
    grant('email-notifications.read', 'read', 'email-notifications')
    grant('activity-logs.read', 'read', 'activity-logs')
    grant('kpi-target.read', 'read', 'kpi-target')
    grant('api-tokens.read', 'read', 'api-tokens')
    grant('sap-employees.read', 'read', 'sap-employees')
    grant('sap-employees.create', 'create', 'sap-employees')
    grant('sap-employees.update', 'update', 'sap-employees')

    grant('units.access', 'read', 'units')
    grant('components.access', 'read', 'components')
    grant('hour-meters.access', 'read', 'hour-meters')
    grant('forecasts.access', 'read', 'forecasts')
    grant('replacements.access', 'read', 'replacements')
    if (perms.includes('units.access')) {
      can('read', 'replacements')
    }
    grant('cannibals.access', 'read', 'cannibals')
    grant('reports.access', 'read', 'reports')
    grant('sos.access', 'read', 'sos')
    grant('inspections.access', 'read', 'inspections')
    if (hasAnyCode(perms, ['sos.access', 'inspections.access', 'reports.access', 'units.access'])) {
      can('read', 'condition-dashboard')
    }

    // FMS — Fundamental Maintenance (FMS-style permission codes)
    grant('maintenance-type.read', 'read', 'maintenance-type')
    grant('maintenance-type.create', 'create', 'maintenance-type')
    grant('maintenance-type.update', 'update', 'maintenance-type')
    grant('maintenance-type.delete', 'delete', 'maintenance-type')
    grant('maintenance-plan.read', 'read', 'maintenance-plan')
    grant('maintenance-plan.create', 'create', 'maintenance-plan')
    grant('maintenance-plan.update', 'update', 'maintenance-plan')
    grant('maintenance-plan.delete', 'delete', 'maintenance-plan')
    grant('exports.maintenance_plans', 'export', 'maintenance-plan')
    grant('imports.maintenance_plans', 'import', 'maintenance-plan')
    grant('maintenance-actual.read', 'read', 'maintenance-actual')
    grant('maintenance-actual.create', 'create', 'maintenance-actual')
    grant('maintenance-actual.update', 'update', 'maintenance-actual')
    grant('maintenance-actual.delete', 'delete', 'maintenance-actual')
    grant('breakdown.read', 'read', 'breakdown')
    grant('breakdown.create', 'create', 'breakdown')
    grant('breakdown.update', 'update', 'breakdown')
    grant('breakdown.cancel', 'cancel', 'breakdown')
    grant('breakdown.delete', 'delete', 'breakdown')
    grant('exports.maintenance_actuals', 'export', 'maintenance-actual')
    grant('imports.maintenance_actuals', 'import', 'maintenance-actual')
    grant('maintenance-dashboard.read', 'read', 'maintenance-dashboard')

    if (hasAnyCode(perms, FORECAST_APPROVE_PERMISSIONS_LIST)) {
      can('read', 'forecast-approvals')
    }

    if (hasAnyCode(perms, CANNIBAL_APPROVE_PERMISSIONS_LIST)) {
      can('read', 'cannibals-approvals')
    }

    const operationalCodes = [
      'forecasts.create',
      'forecasts.update',
      'replacements.create',
      'replacements.update',
      'replacements.edit.close',
      'cannibals.create',
      'cannibals.update',
      'components.update',
      'hour-meters.create'
    ]
    if (hasAnyCode(perms, operationalCodes)) {
      can(['create', 'update'], 'all')
    }
  }

  return new AppAbility(rules, {
    // https://casl.js.org/v5/en/guide/subject-type-detection
    // @ts-ignore
    detectSubjectType: object => object.type
  })
}

export function userHasPermission(permissions, permissionCode) {
  if (!isAclEnabled()) return true

  const perms = Array.isArray(permissions) ? permissions : []
  if (perms.includes('system.admin')) return true

  return perms.includes(permissionCode)
}

export function userHasAnyPermission(permissions, permissionCodes) {
  if (!isAclEnabled()) return true

  const perms = Array.isArray(permissions) ? permissions : []
  if (perms.includes('system.admin')) return true

  return permissionCodes.some(code => perms.includes(code))
}

/** Page-level access when ACL is enabled. */
export function canAccessPage(permissions, aclAbilities, routeAccess) {
  if (!isAclEnabled()) return true

  const perms = Array.isArray(permissions) ? permissions : []

  if (aclAbilities?.permission) {
    return userHasPermission(perms, aclAbilities.permission)
  }

  if (routeAccess?.allOf?.length) {
    return routeAccess.allOf.every(code => userHasPermission(perms, code))
  }

  if (routeAccess?.permission) {
    return userHasPermission(perms, routeAccess.permission)
  }

  if (routeAccess?.anyOf?.length) {
    return userHasAnyPermission(perms, routeAccess.anyOf)
  }

  if (aclAbilities?.action === 'manage' && aclAbilities?.subject === 'all') {
    return perms.length > 0
  }

  const ability = buildAbilityFromPermissions(perms)

  return ability.can(aclAbilities.action, aclAbilities.subject)
}

/** @deprecated Use buildAbilityFromPermissions */
export const buildAbilityFor = (role, subject) => {
  if (role === 'admin' || role === 'ADMIN' || role === 'SUPER USER') {
    return buildAbilityFromPermissions(['system.admin'])
  }

  const { can, rules } = new AbilityBuilder(AppAbility)
  can(['read', 'create', 'update', 'delete'], subject)

  return new AppAbility(rules, {
    // @ts-ignore
    detectSubjectType: object => object.type
  })
}

export const defaultACLObj = {
  action: 'manage',
  subject: 'all'
}

export default buildAbilityFromPermissions
