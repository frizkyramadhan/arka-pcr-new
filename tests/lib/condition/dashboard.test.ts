/** Dashboard Condition: periode MTD/YTD, bucket eval SOS, dan KPI dari sample. */
import { describe, expect, it } from 'vitest'

import {
  buildConditionDashboard,
  isSosAttention,
  isSosUrgent,
  resolveConditionPeriod
} from '@/lib/condition/dashboard'

const now = new Date('2026-12-22T10:00:00')

describe('resolveConditionPeriod', () => {
  it('uses year-to-date through the selected month', () => {
    const period = resolveConditionPeriod('2025-01', 'YTD', now)

    expect(period.start).toBe('2025-01-01')
    expect(period.end).toBe('2025-01-31')
    expect(period.previousStart).toBe('2024-01-01')
    expect(period.compareLabel).toBe('vs last year')
  })

  it('uses the selected month for MTD', () => {
    const period = resolveConditionPeriod('2025-03', 'MTD', now)

    expect(period.start).toBe('2025-03-01')
    expect(period.end).toBe('2025-03-31')
    expect(period.previousStart).toBe('2025-02-01')
    expect(period.compareLabel).toBe('vs last month')
  })
})

describe('SOS eval buckets', () => {
  it('treats truncated Urgent/Attention labels as alerts', () => {
    expect(isSosUrgent('Urgen')).toBe(true)
    expect(isSosUrgent('C')).toBe(true)
    expect(isSosAttention('Atten')).toBe(true)
    expect(isSosAttention('Norma')).toBe(false)
  })
})

describe('buildConditionDashboard', () => {
  it('counts period samples and current condition snapshot', () => {
    const period = resolveConditionPeriod('2025-01', 'YTD', now)
    const data = buildConditionDashboard({
      period,
      sos: [
        {
          idSos: 1,
          fleetUnitId: 113,
          unitNo: 'RD 076',
          projectCode: '022C',
          sampleDate: '2025-01-07',
          evalCode: 'Normal',
          labNo: 'LAB-1',
          compDesc: 'TRANSMISSION'
        },
        {
          idSos: 2,
          fleetUnitId: 113,
          unitNo: 'RD 076',
          projectCode: '022C',
          sampleDate: '2025-01-08',
          evalCode: 'Urgen',
          labNo: 'LAB-2',
          compDesc: 'ENGINE'
        }
      ],
      inspections: [
        {
          idIns: 9,
          fleetUnitId: 113,
          unitNo: 'RD 076',
          projectCode: '022C',
          insDate: '2025-01-07',
          type: 'VI',
          rating: 'C',
          compDesc: 'ENGINE'
        }
      ],
      previousSos: [],
      previousInspections: [],
      conditions: [
        {
          idCondition: 1,
          fleetUnitId: 113,
          unitNo: 'RD 076',
          projectCode: '022C',
          condition: 'CRITICAL',
          sosRating: 'Urgent',
          compDesc: 'ENGINE'
        }
      ],
      latestSosDate: '2025-01-08',
      latestInspectionDate: '2025-01-07'
    })

    expect(data.kpis.sosSamples).toBe(2)
    expect(data.kpis.sosUrgent).toBe(1)
    expect(data.kpis.inspectionCritical).toBe(1)
    expect(data.kpis.conditionCritical).toBe(1)
    expect(data.alertSos[0].evalCode).toBe('Urgent')
    expect(data.criticalConditions[0].unitNo).toBe('RD 076')
    expect(data.trend.find(item => item.key === '2025-01')?.sos).toBe(2)
  })
})
