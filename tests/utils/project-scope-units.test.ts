/**
 * Dropdown unit/project mengikuti project scope user login; 000H melihat semua.
 */
import { describe, expect, it } from 'vitest'

import { filterProjectsByScope, filterUnitsByScope } from '@/src/utils/project-scope'

const projects = [{ project_code: '021C' }, { project_code: '022C' }, { project_code: 'APS' }]
const units = [
  { id: 1, project_code: '021C' },
  { id: 2, project_code: '022C' },
  { id: 3, project_code: 'APS' }
]

describe('project scope unit and project filters', () => {
  it('lets head office 000H see every project and unit', () => {
    const user = { projectCodes: ['000H'] }

    expect(filterProjectsByScope(projects, user)).toEqual(projects)
    expect(filterUnitsByScope(units, user)).toEqual(units)
  })

  it('limits a site user to assigned projects', () => {
    const user = { projectCodes: ['022C'] }

    expect(filterProjectsByScope(projects, user)).toEqual([{ project_code: '022C' }])
    expect(filterUnitsByScope(units, user)).toEqual([{ id: 2, project_code: '022C' }])
  })

  it('hides every unit when the user has no project', () => {
    expect(filterUnitsByScope(units, { projectCodes: [] })).toEqual([])
  })
})
