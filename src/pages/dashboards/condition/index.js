/**
 * Dashboard Condition — SOS, Inspection, dan snapshot status komponen.
 * Pola filter mengikuti DMBD: Period, MTD/YTD, Site, Reset, auto refresh.
 * KPI SOS/Inspection mengikuti periode. Kartu Condition memakai snapshot saat ini.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Switch from '@mui/material/Switch'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'
import { useTheme } from '@mui/material/styles'

import Icon from 'src/@core/components/icon'
import CustomChip from 'src/@core/components/mui/chip'
import CustomTextField from 'src/@core/components/mui/text-field'
import SearchableSelect from 'src/@core/components/mui/searchable-select'
import ReactApexcharts from 'src/@core/components/react-apexcharts'
import { useAuth } from 'src/hooks/useAuth'
import useProjects from 'src/hooks/useProjects'
import arkaApi from 'src/utils/arka-api'
import { formatDisplayDate } from 'src/utils/date-format'

const EVAL_COLOR = {
  Normal: 'success',
  Attention: 'warning',
  Urgent: 'error',
  A: 'success',
  B: 'warning',
  C: 'error',
  D: 'error',
  X: 'secondary'
}

const CONDITION_COLOR = { NORMAL: 'success', ATTENTION: 'warning', CRITICAL: 'error' }

const currentMonthValue = () => {
  const now = new Date()

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const shiftMonth = (value, delta) => {
  const [year, month] = value.split('-').map(Number)
  const date = new Date(year, month - 1 + delta, 1)

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

const stepButtonSx = {
  width: 40,
  minWidth: 40,
  maxWidth: 40,
  height: '100%',
  p: 0,
  flex: '0 0 40px',
  borderRadius: 1,
  border: theme => `1px solid ${theme.palette.divider}`
}

const monthFieldSx = {
  width: 180,
  minWidth: 180,
  maxWidth: 180,
  m: 0,
  flex: '0 0 180px',
  alignItems: 'stretch',
  '& .MuiInputBase-root': { width: '100%', height: '100%', minWidth: 0 },
  '& .MuiInputBase-input': { width: '100%', minWidth: 0 }
}

const formatQty = value => {
  if (value == null || value === '') return '—'
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'

  return number.toLocaleString('en-US', { maximumFractionDigits: 0 })
}

const formatTrendDay = value => {
  if (/^\d{4}-\d{2}$/.test(value)) {
    const date = new Date(`${value}-01T00:00:00`)

    return date.toLocaleDateString('en-GB', { month: 'short' })
  }

  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

const Delta = ({ value, label }) => {
  if (value == null) {
    return (
      <Typography variant='caption' sx={{ color: 'text.secondary' }}>
        Current snapshot
      </Typography>
    )
  }

  const up = value > 0
  const down = value < 0
  const color = up ? 'success.main' : down ? 'error.main' : 'text.secondary'
  const icon = up ? 'tabler:arrow-up' : down ? 'tabler:arrow-down' : 'tabler:minus'

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color }}>
      <Icon icon={icon} fontSize='0.95rem' />
      <Typography variant='caption' sx={{ color, fontWeight: 600 }}>
        {Math.abs(value).toLocaleString('en-US')} {label}
      </Typography>
    </Box>
  )
}

const KpiCard = ({ icon, color, label, value, unit, delta, compareLabel }) => (
  <Card
    sx={{
      p: 3,
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      borderTop: theme => `3px solid ${theme.palette[color].main}`
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: `${color}.main` }}>
      <Icon icon={icon} fontSize='1.35rem' />
      <Typography variant='caption' sx={{ fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.2 }}>
        {label}
      </Typography>
    </Box>
    <Typography variant='h4' sx={{ fontWeight: 700 }}>
      {value}
      <Typography component='span' variant='body2' sx={{ ml: 1, color: 'text.secondary', fontWeight: 600 }}>
        {unit}
      </Typography>
    </Typography>
    <Box sx={{ mt: 'auto' }}>
      <Delta value={delta} label={compareLabel} />
    </Box>
  </Card>
)

const Field = ({ label, children, sx }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 180, flex: '1 1 180px', ...sx }}>
    <Typography
      variant='caption'
      sx={{ mb: 1, fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.4 }}
    >
      {label}
    </Typography>
    <Box sx={{ flex: 1, display: 'flex', alignItems: 'stretch' }}>{children}</Box>
  </Box>
)

const Panel = ({ title, action, children }) => (
  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
    <Box sx={{ px: 4, pt: 3.5, pb: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <Typography variant='h6' sx={{ fontWeight: 600, flex: 1, minWidth: 0 }}>
        {title}
      </Typography>
      {action}
    </Box>
    <Box sx={{ px: 4, pb: 4, flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</Box>
  </Card>
)

const EmptyChart = ({ text }) => (
  <Box
    sx={{
      flex: 1,
      minHeight: 160,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'text.disabled',
      border: theme => `1px dashed ${theme.palette.divider}`,
      borderRadius: 1
    }}
  >
    <Typography variant='body2' sx={{ color: 'text.secondary', textAlign: 'center', px: 4 }}>
      {text}
    </Typography>
  </Box>
)

const pieOptions = (theme, labels, unit) => ({
  chart: { toolbar: { show: false }, background: 'transparent' },
  labels,
  colors: [
    theme.palette.success.main,
    theme.palette.warning.main,
    theme.palette.error.main,
    theme.palette.info.main,
    theme.palette.primary.main,
    theme.palette.secondary.main,
    theme.palette.success.dark,
    theme.palette.error.dark
  ],
  stroke: { width: 2, colors: [theme.palette.background.paper] },
  legend: {
    position: 'right',
    labels: { colors: theme.palette.text.primary },
    formatter: (name, opts) => {
      const value = opts.w.globals.series[opts.seriesIndex]
      const total = opts.w.globals.series.reduce((sum, item) => sum + item, 0)
      const percent = total ? Math.round((value / total) * 100) : 0

      return `${name} (${value}) ${percent}%`
    }
  },
  dataLabels: {
    enabled: true,
    formatter: value => `${Math.round(value)}%`
  },
  tooltip: { y: { formatter: value => `${value} ${unit}` } }
})

const gridLocale = {
  MuiTablePagination: {
    labelDisplayedRows: ({ from, to, count }) => `Showing ${from} to ${to} of ${count} data`
  }
}

const ConditionDashboardPage = () => {
  const theme = useTheme()
  const { user } = useAuth()
  const { projects: projectsFromApi } = useProjects()
  const [projectId, setProjectId] = useState('')
  const [period, setPeriod] = useState(currentMonthValue)
  const [mode, setMode] = useState('YTD')
  const [autoOn, setAutoOn] = useState(true)
  const [everyMin, setEveryMin] = useState(5)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const jumpedToLatest = useRef(false)

  const projectCodes = useMemo(
    () => (user?.projectCodes ?? []).map(code => String(code).trim().toUpperCase()).filter(Boolean),
    [user?.projectCodes]
  )
  const isHeadOffice = projectCodes.includes('000H') || projectCodes.includes('001H')
  const siteCodes = useMemo(() => projectCodes.filter(code => code !== '000H' && code !== '001H'), [projectCodes])
  const projectLocked = !isHeadOffice && siteCodes.length === 1

  const projectOptions = useMemo(() => {
    const list = projectsFromApi || []
    if (isHeadOffice) return list
    if (!projectCodes.length) return []

    return list.filter(project =>
      projectCodes.includes(
        String(project.value ?? '')
          .trim()
          .toUpperCase()
      )
    )
  }, [isHeadOffice, projectCodes, projectsFromApi])

  useEffect(() => {
    if (!projectLocked) return
    const only = projectOptions[0]?.value
    if (only) setProjectId(String(only))
  }, [projectLocked, projectOptions])

  const load = useCallback(
    async silent => {
      if (!silent) setLoading(true)
      try {
        const response = await arkaApi.get('/dashboard/condition', {
          params: {
            ...(projectId ? { projectCode: projectId } : {}),
            period,
            mode
          }
        })
        setData(response.data)
        setError(null)
      } catch (loadError) {
        setError(loadError?.response?.data?.error || 'Could not load the Condition dashboard')
      } finally {
        setLoading(false)
      }
    },
    [projectId, period, mode]
  )

  useEffect(() => {
    load(false)
  }, [load])

  useEffect(() => {
    if (!autoOn) return undefined
    const timer = setInterval(() => load(true), everyMin * 60 * 1000)

    const onVisible = () => {
      if (document.visibilityState === 'visible') load(true)
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [autoOn, everyMin, load])

  // Sample SOS/Inspection terakhir bisa lebih lama dari bulan berjalan. Loncat sekali ke bulan data terakhir.
  useEffect(() => {
    if (jumpedToLatest.current || !data?.kpis) return
    const latest = [data.latestSosDate, data.latestInspectionDate].filter(Boolean).sort().at(-1)
    jumpedToLatest.current = true
    if (!latest) return
    const latestMonth = latest.slice(0, 7)
    if (data.kpis.sosSamples + data.kpis.inspections === 0 && latestMonth < period) {
      setPeriod(latestMonth)
    }
  }, [data, period])

  const reset = () => {
    if (!projectLocked) setProjectId('')
    setPeriod(currentMonthValue())
    setMode('YTD')
    jumpedToLatest.current = true
  }

  const kpis = data?.kpis
  const siteTitle = projectId || 'All Site'
  const labelColor = theme.palette.text.secondary

  const chartBase = {
    chart: { toolbar: { show: false }, background: 'transparent' },
    grid: { borderColor: theme.palette.divider },
    dataLabels: { style: { colors: [theme.palette.text.primary] } }
  }

  const sosColumns = [
    { field: 'date', headerName: 'Sample Date', minWidth: 130, valueFormatter: ({ value }) => formatDisplayDate(value, '—') },
    { field: 'site', headerName: 'Site', minWidth: 90 },
    { field: 'unitNo', headerName: 'Unit No', minWidth: 120 },
    { field: 'component', headerName: 'Component', minWidth: 160, flex: 1, valueFormatter: ({ value }) => value || '—' },
    {
      field: 'evalCode',
      headerName: 'Eval',
      minWidth: 120,
      renderCell: ({ value }) => (
        <CustomChip size='small' skin='light' color={EVAL_COLOR[value] || 'secondary'} label={value || '—'} />
      )
    },
    { field: 'labNo', headerName: 'Lab No', minWidth: 120, valueFormatter: ({ value }) => value || '—' }
  ]

  const inspectionColumns = [
    { field: 'date', headerName: 'Ins Date', minWidth: 130, valueFormatter: ({ value }) => formatDisplayDate(value, '—') },
    { field: 'site', headerName: 'Site', minWidth: 90 },
    { field: 'unitNo', headerName: 'Unit No', minWidth: 120 },
    { field: 'type', headerName: 'Type', minWidth: 140 },
    { field: 'component', headerName: 'Component', minWidth: 160, flex: 1, valueFormatter: ({ value }) => value || '—' },
    {
      field: 'rating',
      headerName: 'Rating',
      minWidth: 100,
      renderCell: ({ value }) => (
        <CustomChip size='small' skin='light' color={EVAL_COLOR[value] || 'secondary'} label={value || '—'} />
      )
    }
  ]

  const conditionColumns = [
    { field: 'site', headerName: 'Site', minWidth: 90 },
    { field: 'unitNo', headerName: 'Unit No', minWidth: 120 },
    { field: 'component', headerName: 'Component', minWidth: 180, flex: 1, valueFormatter: ({ value }) => value || '—' },
    {
      field: 'condition',
      headerName: 'Condition',
      minWidth: 130,
      renderCell: ({ value }) => (
        <CustomChip size='small' skin='light' color={CONDITION_COLOR[value] || 'secondary'} label={value || '—'} />
      )
    },
    { field: 'sosRating', headerName: 'SOS Rating', minWidth: 120, valueFormatter: ({ value }) => value || '—' }
  ]

  return (
    <Grid container spacing={5}>
      <Grid item xs={12} sx={{ display: 'flex', alignItems: 'flex-start', gap: 4, flexWrap: 'wrap' }}>
        <Box sx={{ flex: 1, minWidth: 280 }}>
          <Typography variant='h4' sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Condition Monitoring – {siteTitle}
          </Typography>
          <Typography sx={{ color: 'text.secondary' }}>
            SOS, Inspection, dan status komponen dari data yang sudah tercatat
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
          <Button
            component={Link}
            href={projectId ? `/sos/?projectCode=${encodeURIComponent(projectId)}` : '/sos/'}
            variant='tonal'
            color='primary'
            startIcon={<Icon icon='tabler:droplet' />}
          >
            SOS
          </Button>
          <Button
            component={Link}
            href={projectId ? `/inspections/?projectCode=${encodeURIComponent(projectId)}` : '/inspections/'}
            variant='tonal'
            color='primary'
            startIcon={<Icon icon='tabler:clipboard-check' />}
          >
            Inspection
          </Button>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Switch size='small' color='success' checked={autoOn} onChange={event => setAutoOn(event.target.checked)} />
            <Box>
              <Typography variant='body2' sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                Auto refresh
              </Typography>
              <Typography variant='caption' sx={{ color: 'text.secondary' }}>
                {autoOn ? `Setiap ${everyMin} menit` : 'Dimatikan'}
              </Typography>
            </Box>
          </Box>
          <CustomTextField
            select
            size='small'
            label='Interval'
            value={everyMin}
            disabled={!autoOn}
            onChange={event => setEveryMin(Number(event.target.value))}
            sx={{ width: 150 }}
          >
            {[1, 5, 10, 15].map(minutes => (
              <MenuItem key={minutes} value={minutes}>
                Every {minutes} min
              </MenuItem>
            ))}
          </CustomTextField>
        </Box>
      </Grid>

      <Grid item xs={12}>
        <Card sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: 4 }}>
            <Field label='Period' sx={{ flex: '0 0 auto', minWidth: 0 }}>
              <Box sx={{ display: 'inline-flex', alignItems: 'stretch', gap: 2 }}>
                <Tooltip title='Previous month'>
                  <IconButton
                    sx={stepButtonSx}
                    onClick={() => {
                      jumpedToLatest.current = true
                      setPeriod(current => shiftMonth(current, -1))
                    }}
                  >
                    <Icon icon='tabler:chevron-left' />
                  </IconButton>
                </Tooltip>
                <CustomTextField
                  type='month'
                  size='small'
                  value={period}
                  inputProps={{ max: currentMonthValue() }}
                  onChange={event => {
                    const next = event.target.value
                    if (next && next <= currentMonthValue()) {
                      jumpedToLatest.current = true
                      setPeriod(next)
                    }
                  }}
                  sx={monthFieldSx}
                />
                <Tooltip title='Next month'>
                  <Box component='span' sx={{ display: 'inline-flex', width: 40, flex: '0 0 40px' }}>
                    <IconButton
                      sx={stepButtonSx}
                      disabled={period >= currentMonthValue()}
                      onClick={() => {
                        jumpedToLatest.current = true
                        setPeriod(current => shiftMonth(current, 1))
                      }}
                    >
                      <Icon icon='tabler:chevron-right' />
                    </IconButton>
                  </Box>
                </Tooltip>
              </Box>
            </Field>
            <Field label='View' sx={{ flex: '0 0 auto', minWidth: 0 }}>
              <ToggleButtonGroup
                exclusive
                color='primary'
                value={mode}
                onChange={(_event, next) => {
                  if (next) setMode(next)
                }}
                sx={{ height: '100%', '& .MuiToggleButton-root': { height: '100%', px: 5, py: 0 } }}
              >
                <ToggleButton value='MTD'>MTD</ToggleButton>
                <ToggleButton value='YTD'>YTD</ToggleButton>
              </ToggleButtonGroup>
            </Field>
            <Field label='Site'>
              <SearchableSelect
                value={projectId}
                disabled={projectLocked}
                disableClearable={projectLocked}
                onChange={event => setProjectId(event.target.value || '')}
                options={[
                  ...(projectLocked ? [] : [{ value: '', label: 'All Site' }]),
                  ...projectOptions.map(project => ({
                    value: String(project.value),
                    label: project.label || project.value
                  }))
                ]}
              />
            </Field>
            <Box sx={{ display: 'flex', alignItems: 'flex-end' }}>
              <Button variant='tonal' color='secondary' startIcon={<Icon icon='tabler:refresh' />} onClick={reset}>
                Reset
              </Button>
            </Box>
          </Box>
          {data?.period?.mode ? (
            <Typography variant='body2' sx={{ color: 'text.secondary', mt: 4 }}>
              Showing{' '}
              <Box component='span' sx={{ fontWeight: 600 }}>
                {data.period.mode}
              </Box>{' '}
              {formatDisplayDate(data.period.start)} – {formatDisplayDate(data.period.end)}. Month to date is the
              selected month only. Year to date is 1 January through the end of the selected month. Condition cards use
              the current component snapshot
              {data.latestSosDate ? `. Latest SOS ${formatDisplayDate(data.latestSosDate)}` : ''}
              {data.latestInspectionDate ? `. Latest inspection ${formatDisplayDate(data.latestInspectionDate)}` : ''}.
            </Typography>
          ) : null}
        </Card>
      </Grid>

      {loading && !data ? (
        <Grid item xs={12} sx={{ pt: '0 !important' }}>
          <LinearProgress />
        </Grid>
      ) : null}
      {error ? (
        <Grid item xs={12}>
          <Alert severity='error'>{error}</Alert>
        </Grid>
      ) : null}

      {kpis ? (
        <>
          <Grid item xs={12}>
            <Box
              sx={{
                display: 'grid',
                gap: 4,
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)', xl: 'repeat(6, 1fr)' }
              }}
            >
              <KpiCard
                icon='tabler:droplet'
                color='primary'
                label='SOS samples'
                value={formatQty(kpis.sosSamples)}
                unit='Sample'
                delta={kpis.delta.sosSamples}
                compareLabel={data.period?.compareLabel}
              />
              <KpiCard
                icon='tabler:alert-triangle'
                color='error'
                label='SOS urgent'
                value={formatQty(kpis.sosUrgent)}
                unit='Sample'
                delta={kpis.delta.sosUrgent}
                compareLabel={data.period?.compareLabel}
              />
              <KpiCard
                icon='tabler:alert-circle'
                color='warning'
                label='SOS attention'
                value={formatQty(kpis.sosAttention)}
                unit='Sample'
                delta={kpis.delta.sosAttention}
                compareLabel={data.period?.compareLabel}
              />
              <KpiCard
                icon='tabler:clipboard-check'
                color='info'
                label='Inspections'
                value={formatQty(kpis.inspections)}
                unit='Record'
                delta={kpis.delta.inspections}
                compareLabel={data.period?.compareLabel}
              />
              <KpiCard
                icon='tabler:circle-x'
                color='error'
                label='Inspection C / X'
                value={formatQty(kpis.inspectionCritical)}
                unit='Record'
                delta={kpis.delta.inspectionCritical}
                compareLabel={data.period?.compareLabel}
              />
              <KpiCard
                icon='tabler:activity'
                color='secondary'
                label='Condition critical'
                value={formatQty(kpis.conditionCritical)}
                unit='Component'
                delta={null}
              />
            </Box>
          </Grid>

          <Grid item xs={12} md={6}>
            <Panel title={data.period?.mode ? `SOS and inspection trend (${data.period.mode})` : 'SOS and inspection trend'}>
              {(data.trend ?? []).some(item => item.sos || item.inspections) ? (
                <ReactApexcharts
                  type='area'
                  height={280}
                  series={[
                    { name: 'SOS', data: data.trend.map(item => item.sos) },
                    { name: 'Inspection', data: data.trend.map(item => item.inspections) }
                  ]}
                  options={{
                    ...chartBase,
                    colors: [theme.palette.primary.main, theme.palette.info.main],
                    stroke: { curve: 'smooth', width: 3 },
                    fill: { type: 'gradient', gradient: { opacityFrom: 0.25, opacityTo: 0.02 } },
                    markers: { size: 4 },
                    dataLabels: { enabled: false },
                    xaxis: {
                      categories: data.trend.map(item => formatTrendDay(item.key)),
                      labels: { style: { colors: labelColor } }
                    },
                    yaxis: { labels: { style: { colors: labelColor } } },
                    legend: { labels: { colors: theme.palette.text.primary } }
                  }}
                />
              ) : (
                <EmptyChart text='Tidak ada sample SOS atau inspection pada periode ini.' />
              )}
            </Panel>
          </Grid>
          <Grid item xs={12} md={6}>
            <Panel title='Current condition mix'>
              {(data.conditionMix ?? []).length ? (
                <ReactApexcharts
                  type='pie'
                  height={280}
                  series={data.conditionMix.map(item => item.count)}
                  options={pieOptions(
                    theme,
                    data.conditionMix.map(item => item.name),
                    'component'
                  )}
                />
              ) : (
                <EmptyChart text='Tidak ada snapshot condition.' />
              )}
            </Panel>
          </Grid>

          <Grid item xs={12} md={4}>
            <Panel title='SOS evaluation mix'>
              {(data.sosMix ?? []).length ? (
                <ReactApexcharts
                  type='pie'
                  height={280}
                  series={data.sosMix.map(item => item.count)}
                  options={pieOptions(
                    theme,
                    data.sosMix.map(item => item.name),
                    'sample'
                  )}
                />
              ) : (
                <EmptyChart text='Tidak ada sample SOS pada periode ini.' />
              )}
            </Panel>
          </Grid>
          <Grid item xs={12} md={4}>
            <Panel title='Inspection rating mix'>
              {(data.inspectionMix ?? []).length ? (
                <ReactApexcharts
                  type='pie'
                  height={280}
                  series={data.inspectionMix.map(item => item.count)}
                  options={pieOptions(
                    theme,
                    data.inspectionMix.map(item => item.name),
                    'record'
                  )}
                />
              ) : (
                <EmptyChart text='Tidak ada inspection pada periode ini.' />
              )}
            </Panel>
          </Grid>
          <Grid item xs={12} md={4}>
            <Panel title='Inspection by type'>
              {(data.inspectionByType ?? []).length ? (
                <ReactApexcharts
                  type='bar'
                  height={250}
                  series={[{ name: 'Record', data: data.inspectionByType.map(item => item.count) }]}
                  options={{
                    ...chartBase,
                    colors: [theme.palette.info.main],
                    plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '55%' } },
                    dataLabels: { enabled: true, style: { colors: [theme.palette.text.primary] } },
                    xaxis: {
                      categories: data.inspectionByType.map(item => item.name),
                      labels: { style: { colors: labelColor } }
                    },
                    yaxis: { labels: { style: { colors: theme.palette.text.primary, fontSize: '11px' } } }
                  }}
                />
              ) : (
                <EmptyChart text='Tidak ada inspection pada periode ini.' />
              )}
            </Panel>
          </Grid>

          {(data.sosBySite ?? []).length ? (
            <Grid item xs={12} md={6}>
              <Panel title='SOS by site'>
                <ReactApexcharts
                  type='pie'
                  height={280}
                  series={data.sosBySite.map(item => item.count)}
                  options={pieOptions(
                    theme,
                    data.sosBySite.map(item => item.name),
                    'sample'
                  )}
                />
              </Panel>
            </Grid>
          ) : null}

          <Grid item xs={12} md={(data.sosBySite ?? []).length ? 6 : 12}>
            <Panel title='Condition attention and critical'>
              <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', mb: 2 }}>
                <CustomChip size='small' skin='light' color='success' label={`Normal ${formatQty(kpis.conditionNormal)}`} />
                <CustomChip
                  size='small'
                  skin='light'
                  color='warning'
                  label={`Attention ${formatQty(kpis.conditionAttention)}`}
                />
                <CustomChip size='small' skin='light' color='error' label={`Critical ${formatQty(kpis.conditionCritical)}`} />
              </Box>
              <Typography variant='body2' sx={{ color: 'text.secondary' }}>
                Snapshot komponen saat ini, tidak mengikuti periode SOS/Inspection.
              </Typography>
            </Panel>
          </Grid>

          <Grid item xs={12} xl={6}>
            <Card>
              <Box sx={{ px: 4, pt: 3.5, pb: 2 }}>
                <Typography variant='h6' sx={{ fontWeight: 600 }}>
                  SOS attention and urgent
                </Typography>
              </Box>
              <DataGrid
                autoHeight
                rows={data.alertSos ?? []}
                columns={sosColumns}
                disableRowSelectionOnClick
                pageSizeOptions={[5, 10]}
                initialState={{ pagination: { paginationModel: { pageSize: 5 } } }}
                localeText={gridLocale}
                sx={{ border: 0, '& .MuiDataGrid-cell': { alignItems: 'center' } }}
              />
            </Card>
          </Grid>
          <Grid item xs={12} xl={6}>
            <Card>
              <Box sx={{ px: 4, pt: 3.5, pb: 2 }}>
                <Typography variant='h6' sx={{ fontWeight: 600 }}>
                  Inspection C / X
                </Typography>
              </Box>
              <DataGrid
                autoHeight
                rows={data.alertInspections ?? []}
                columns={inspectionColumns}
                disableRowSelectionOnClick
                pageSizeOptions={[5, 10]}
                initialState={{ pagination: { paginationModel: { pageSize: 5 } } }}
                localeText={gridLocale}
                sx={{ border: 0, '& .MuiDataGrid-cell': { alignItems: 'center' } }}
              />
            </Card>
          </Grid>
          <Grid item xs={12}>
            <Card>
              <Box sx={{ px: 4, pt: 3.5, pb: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                <Typography variant='h6' sx={{ fontWeight: 600, flex: 1 }}>
                  Current critical and attention components
                </Typography>
                <Button component={Link} href='/reports/conditions/' variant='tonal' size='small'>
                  Condition report
                </Button>
              </Box>
              <DataGrid
                autoHeight
                rows={data.criticalConditions ?? []}
                columns={conditionColumns}
                disableRowSelectionOnClick
                pageSizeOptions={[10, 20]}
                initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
                localeText={gridLocale}
                sx={{ border: 0, '& .MuiDataGrid-cell': { alignItems: 'center' } }}
              />
            </Card>
          </Grid>
          <Grid item xs={12}>
            <Typography variant='caption' sx={{ display: 'block', textAlign: 'center', color: 'text.secondary' }}>
              {autoOn ? `Data auto refresh setiap ${everyMin} menit` : 'Auto refresh dimatikan'}
            </Typography>
          </Grid>
        </>
      ) : null}
    </Grid>
  )
}

ConditionDashboardPage.acl = {
  action: 'read',
  subject: 'condition-dashboard'
}

ConditionDashboardPage.pageTitle = 'Condition Monitoring'

export default ConditionDashboardPage
