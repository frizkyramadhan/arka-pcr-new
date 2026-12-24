/**
 * Daftar SOS lintas unit — menu Condition → SOS.
 * Filter project/unit/component; tambah record dari dialog (unit dipilih di form bila filter kosong).
 */
import { useCallback, useMemo, useState } from 'react'

import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'

import toast from 'react-hot-toast'

import DeleteConfirmDialog from 'src/@core/components/delete-confirm-dialog'
import SearchableSelect from 'src/@core/components/mui/searchable-select'
import CustomTextField from 'src/@core/components/mui/text-field'
import PageHeader from 'src/@core/components/page-header'
import TableRowActions from 'src/@core/components/table-row-actions'

import arkaApi from 'src/utils/arka-api'
import { submitConditionImport } from 'src/utils/condition-import'
import { downloadExport } from 'src/utils/export-download'

import useCan from 'src/hooks/useCan'
import useReportPage from 'src/hooks/useReportPage'

import SosRatingChip from 'src/views/pcr/forecasts/SosRatingChip'
import ReportTableHeader from 'src/views/pcr/reports/ReportTableHeader'
import { buildSosReportColumns } from 'src/views/pcr/reports/reportGridColumns'
import ConditionImportResultDialog from 'src/views/pcr/condition/ConditionImportResultDialog'
import SosDialog from 'src/views/pcr/sos/SosDialog'
import { SOS_EVAL_OPTIONS } from 'src/views/pcr/sos/sosEvalOptions'
import { buildSosActions } from 'src/views/pcr/sos/sosRowActions'

const EVAL_OPTIONS = ['', ...SOS_EVAL_OPTIONS]

const SosListPage = () => {
  const { can } = useCan()
  const canCreate = can('sos.create')
  const canEdit = can('sos.update')
  const canDelete = can('sos.delete')
  const canExport = can('exports.sos')

  const [evalFilter, setEvalFilter] = useState('')
  const [sampleDateFrom, setSampleDateFrom] = useState('')
  const [sampleDateTo, setSampleDateTo] = useState('')
  const [woNoFilter, setWoNoFilter] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [dialogUnit, setDialogUnit] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [importResult, setImportResult] = useState(null)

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
    exportParams,
    reload
  } = useReportPage({
    apiPath: '/sos',
    filterParams: domainFilterParams,
    defaultSortField: 'sampleDate',
    defaultSortOrder: 'desc'
  })

  const handleExport = useCallback(async () => {
    try {
      await downloadExport('sos', exportParams, 'sos.xlsx')
    } catch {
      toast.error('Export failed')
    }
  }, [exportParams])

  const handleImport = async event => {
    const file = event.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    if (fleetUnitId) formData.append('fleetUnitId', fleetUnitId)

    try {
      await submitConditionImport({
        url: '/imports/sos',
        formData,
        noun: 'SOS record(s)',
        reload,
        showResult: setImportResult,
        toast
      })
    } finally {
      event.target.value = ''
    }
  }

  const openDialogForUnit = async (unitId, record) => {
    if (!unitId) {
      setDialogUnit(null)
      setSelected(record)
      setDrawerOpen(true)

      return
    }

    try {
      const { data } = await arkaApi.get(`/fleet/units/${unitId}`)
      setDialogUnit(data)
      setSelected(record)
      setDrawerOpen(true)
    } catch (error) {
      toast.error(error.response?.data?.error ?? 'Failed to load unit')
    }
  }

  const handleAddClick = () => {
    openDialogForUnit(fleetUnitId || null, null)
  }

  const handleDialogUnitChange = unitId => {
    openDialogForUnit(unitId || null, selected)
  }

  const handleRowAction = useCallback(
    async (action, row) => {
      if (action === 'edit') {
        try {
          const { data } = await arkaApi.get(`/sos/${row.idSos}`)
          await openDialogForUnit(data.fleetUnitId, data)
        } catch (error) {
          toast.error(error.response?.data?.error ?? 'Action failed')
        }

        return
      }

      if (action === 'delete') {
        setDeleteTarget(row)
      }
    },
    []
  )

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return

    setDeleting(true)
    try {
      await arkaApi.delete(`/sos/${deleteTarget.idSos}`)
      toast.success('SOS deleted')
      setDeleteTarget(null)
      reload()
    } catch (error) {
      toast.error(error.response?.data?.error ?? 'Delete failed')
    } finally {
      setDeleting(false)
    }
  }

  const toggleDrawer = () => {
    setDrawerOpen(prev => !prev)
    if (drawerOpen) {
      setSelected(null)
      setDialogUnit(null)
    }
  }

  const columns = useMemo(() => {
    const base = buildSosReportColumns().map(column =>
      column.field === 'evalCode'
        ? {
            ...column,
            renderCell: ({ row }) => <SosRatingChip rating={row.evalCode} />
          }
        : column
    )
    if (!canEdit && !canDelete) return base

    return [
      ...base,
      {
        flex: 0.8,
        minWidth: 180,
        sortable: false,
        field: 'actions',
        headerName: 'Actions',
        renderCell: ({ row }) => (
          <TableRowActions buttonSize='medium' actions={buildSosActions(row, canEdit, canDelete, handleRowAction)} />
        )
      }
    ]
  }, [canDelete, canEdit, handleRowAction])

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <PageHeader
          title={<Typography variant='h4'>SOS</Typography>}
          subtitle={
            <Typography sx={{ color: 'text.secondary' }}>
              Oil analysis records across units.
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
            showExport={canExport}
            onImport={handleImport}
            showImport={canCreate}
            onAdd={handleAddClick}
            addLabel='Add SOS'
            showAdd={canCreate}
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

      <SosDialog
        open={drawerOpen}
        toggle={toggleDrawer}
        record={selected}
        fleetUnitId={dialogUnit?.id ? Number(dialogUnit.id) : Number(fleetUnitId) || 0}
        fleetModelId={dialogUnit?.model_id}
        latestHmUnit={dialogUnit?.latest_hm_unit ?? null}
        unitOptions={equipments}
        unitNo={dialogUnit?.unit_no ?? selected?.unitNo ?? null}
        onUnitChange={handleDialogUnitChange}
        onSaved={reload}
      />

      <ConditionImportResultDialog
        open={Boolean(importResult)}
        result={importResult}
        title='SOS import result'
        onClose={() => setImportResult(null)}
      />

      <DeleteConfirmDialog
        open={Boolean(deleteTarget)}
        title='Delete SOS Record?'
        message={
          deleteTarget
            ? `Are you sure you want to delete this SOS record for ${
                deleteTarget.commod?.comp?.compDesc ?? 'this component'
              }? This will recalculate condition ratings.`
            : ''
        }
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </Grid>
  )
}

SosListPage.authGuard = true

export default SosListPage
