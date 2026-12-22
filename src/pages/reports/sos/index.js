// ** React Imports
import { useCallback, useMemo, useState } from 'react'

// ** MUI Imports
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Custom Components Imports
import SearchableSelect from 'src/@core/components/mui/searchable-select'
import CustomTextField from 'src/@core/components/mui/text-field'
import PageHeader from 'src/@core/components/page-header'

// ** Utils
import { downloadExport } from 'src/utils/export-download'

// ** Hooks
import useReportPage from 'src/hooks/useReportPage'

// ** View Components
import ReportTableHeader from 'src/views/pcr/reports/ReportTableHeader'
import { buildSosReportColumns } from 'src/views/pcr/reports/reportGridColumns'
import { SOS_EVAL_OPTIONS } from 'src/views/pcr/sos/sosEvalOptions'

const EVAL_OPTIONS = ['', ...SOS_EVAL_OPTIONS]

const SosReportPage = () => {
  const [evalFilter, setEvalFilter] = useState('')
  const [sampleDateFrom, setSampleDateFrom] = useState('')
  const [sampleDateTo, setSampleDateTo] = useState('')
  const [woNoFilter, setWoNoFilter] = useState('')

  const domainFilterParams = useMemo(() => {
    const params = {}
    if (evalFilter) params.evalCode = evalFilter
    if (sampleDateFrom) params.sampleDateFrom = sampleDateFrom
    if (sampleDateTo) params.sampleDateTo = sampleDateTo
    if (woNoFilter) params.woNo = woNoFilter

    return params
  }, [evalFilter, sampleDateFrom, sampleDateTo, woNoFilter])

  const {
    projects,
    equipments,
    componentOptions,
    search,
    setSearch,
    projectCode,
    setProjectCode,
    fleetUnitId,
    setFleetUnitId,
    idMod,
    setIdMod,
    showProjectFilter,
    serverGridProps,
    exportParams
  } = useReportPage({
    apiPath: '/sos',
    filterParams: domainFilterParams,
    defaultSortField: 'sampleDate',
    defaultSortOrder: 'desc'
  })

  const handleExport = useCallback(async () => {
    try {
      await downloadExport('sos', exportParams, 'sos-summary.xlsx')
    } catch {
      toast.error('Export failed')
    }
  }, [exportParams])

  const columns = useMemo(() => buildSosReportColumns(), [])

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <PageHeader
          title={<Typography variant='h4'>Summary SOS</Typography>}
          subtitle={
            <Typography sx={{ color: 'text.secondary' }}>
              Project, sample date, unit, component, lab no, and evaluation code
            </Typography>
          }
        />
      </Grid>
      <Grid item xs={12}>
        <Card>
          <ReportTableHeader
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder='Search unit no, component, lab no, evaluation code, WO no…'
            showProjectFilter={showProjectFilter}
            projects={projects}
            projectCode={projectCode}
            onProjectChange={setProjectCode}
            equipments={equipments}
            fleetUnitId={fleetUnitId}
            onUnitChange={setFleetUnitId}
            componentOptions={componentOptions}
            idMod={idMod}
            onComponentChange={setIdMod}
            onExport={handleExport}
          >
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <CustomTextField
                type='date'
                fullWidth
                size='small'
                label='Sample Date From'
                value={sampleDateFrom}
                onChange={e => setSampleDateFrom(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <CustomTextField
                type='date'
                fullWidth
                size='small'
                label='Sample Date To'
                value={sampleDateTo}
                onChange={e => setSampleDateTo(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <SearchableSelect
                size='small'
                label='Evaluation Code'
                value={evalFilter}
                onChange={e => setEvalFilter(e.target.value)}
                options={EVAL_OPTIONS.map(code => ({ value: code, label: code || 'All' }))}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <CustomTextField
                fullWidth
                size='small'
                label='WO No.'
                placeholder='Search WO no…'
                value={woNoFilter}
                onChange={e => setWoNoFilter(e.target.value)}
              />
            </Grid>
          </ReportTableHeader>
          <DataGrid
            autoHeight
            columns={columns}
            getRowId={row => row.idSos}
            disableRowSelectionOnClick
            sx={{ '& .MuiDataGrid-columnHeaders': { borderRadius: 0 } }}
            {...serverGridProps}
          />
        </Card>
      </Grid>
    </Grid>
  )
}

SosReportPage.authGuard = true

export default SosReportPage
