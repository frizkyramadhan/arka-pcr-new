/**
 * Daftar inspection lintas unit — menu Condition → Inspection.
 * Filter project/unit/component/type/rating; tambah record dari drawer (unit dipilih di form bila filter kosong).
 */
import { useCallback, useMemo, useState } from 'react'

import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'

import toast from 'react-hot-toast'

import Icon from 'src/@core/components/icon'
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

import ConditionImportResultDialog from 'src/views/pcr/condition/ConditionImportResultDialog'
import InspectionDrawer from 'src/views/pcr/inspections/InspectionDrawer'
import InspectionPhotosDialog from 'src/views/pcr/inspections/InspectionPhotosDialog'
import { INSPECTION_TYPE_LABELS } from 'src/views/pcr/inspections/inspectionMeta'
import { buildInspectionActions } from 'src/views/pcr/inspections/inspectionRowActions'
import ReportTableHeader from 'src/views/pcr/reports/ReportTableHeader'
import { buildInspectionReportColumns } from 'src/views/pcr/reports/reportGridColumns'

const TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'FC', label: 'Filter Cut' },
  { value: 'MPS', label: 'Magnetic' },
  { value: 'VI', label: 'Visual' },
  { value: 'TA2', label: 'TA2' },
  { value: 'ED', label: 'Electronic' }
]

const RATING_OPTIONS = ['', 'A', 'B', 'C', 'X']

const InspectionListPage = () => {
  const { can } = useCan()
  const canCreate = can('inspections.create')
  const canEdit = can('inspections.update')
  const canDelete = can('inspections.delete')
  const canExport = can('exports.inspections')

  const [typeFilter, setTypeFilter] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [insDateFrom, setInsDateFrom] = useState('')
  const [insDateTo, setInsDateTo] = useState('')
  const [woNoFilter, setWoNoFilter] = useState('')
  const [importResult, setImportResult] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [dialogUnit, setDialogUnit] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [photosTarget, setPhotosTarget] = useState(null)

  const domainFilterParams = useMemo(() => {
    const params = {}
    if (typeFilter) params.type = typeFilter
    if (ratingFilter) params.rating = ratingFilter
    if (insDateFrom) params.insDateFrom = insDateFrom
    if (insDateTo) params.insDateTo = insDateTo
    if (woNoFilter) params.woNo = woNoFilter

    return params
  }, [insDateFrom, insDateTo, ratingFilter, typeFilter, woNoFilter])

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
    apiPath: '/inspections',
    filterParams: domainFilterParams,
    defaultSortField: 'insDate',
    defaultSortOrder: 'desc'
  })

  const handleExport = useCallback(async () => {
    try {
      await downloadExport('inspections', exportParams, 'inspections.xlsx')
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
    if (typeFilter) formData.append('type', typeFilter)

    try {
      await submitConditionImport({
        url: '/imports/inspections',
        formData,
        noun: 'inspection record(s)',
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

  const handleRowAction = useCallback(async (action, row) => {
    if (action === 'edit') {
      try {
        const { data } = await arkaApi.get(`/inspections/${row.idIns}`)
        await openDialogForUnit(data.fleetUnitId, data)
      } catch (error) {
        toast.error(error.response?.data?.error ?? 'Action failed')
      }

      return
    }

    if (action === 'delete') {
      setDeleteTarget(row)
    }
  }, [])

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return

    setDeleting(true)
    try {
      await arkaApi.delete(`/inspections/${deleteTarget.idIns}`)
      toast.success('Inspection deleted')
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
    const base = buildInspectionReportColumns().map(column =>
      column.field === 'type'
        ? {
            ...column,
            valueGetter: ({ row }) => INSPECTION_TYPE_LABELS[row.type] ?? row.type ?? '—'
          }
        : column
    )

    return [
      ...base,
      {
        flex: 0.6,
        minWidth: 120,
        sortable: false,
        field: 'photos',
        headerName: 'Photos',
        renderCell: ({ row }) => {
          const count = row.photoCount ?? row.attachments?.length ?? 0
          if (!count) {
            return (
              <Typography variant='body2' color='text.disabled'>
                —
              </Typography>
            )
          }

          return (
            <Button
              size='small'
              variant='text'
              startIcon={<Icon icon='tabler:photo' />}
              onClick={event => {
                event.stopPropagation()
                setPhotosTarget(row)
              }}
              sx={{ minWidth: 0, px: 1 }}
            >
              View ({count})
            </Button>
          )
        }
      },
      ...(canEdit || canDelete
        ? [
            {
              flex: 0.8,
              minWidth: 180,
              sortable: false,
              field: 'actions',
              headerName: 'Actions',
              renderCell: ({ row }) => (
                <TableRowActions
                  buttonSize='medium'
                  actions={buildInspectionActions(row, canEdit, canDelete, handleRowAction)}
                />
              )
            }
          ]
        : [])
    ]
  }, [canDelete, canEdit, handleRowAction])

  const deleteTypeLabel = INSPECTION_TYPE_LABELS[deleteTarget?.type] ?? deleteTarget?.type ?? 'inspection'

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <PageHeader
          title={<Typography variant='h4'>Inspection</Typography>}
          subtitle={
            <Typography sx={{ color: 'text.secondary' }}>
              Component inspection records across units.
            </Typography>
          }
        />
      </Grid>
      <Grid item xs={12}>
        <Card>
          <ReportTableHeader
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder='Search unit no, component, type, rating, WO no…'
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
            addLabel='Add Inspection'
            showAdd={canCreate}
          >
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <CustomTextField
                type='date'
                fullWidth
                size='small'
                label='Inspection Date From'
                value={insDateFrom}
                onChange={e => setInsDateFrom(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <CustomTextField
                type='date'
                fullWidth
                size='small'
                label='Inspection Date To'
                value={insDateTo}
                onChange={e => setInsDateTo(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <SearchableSelect
                size='small'
                label='Inspection Type'
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                options={TYPE_OPTIONS}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <SearchableSelect
                size='small'
                label='Rating'
                value={ratingFilter}
                onChange={e => setRatingFilter(e.target.value)}
                options={RATING_OPTIONS.map(rating => ({ value: rating, label: rating || 'All' }))}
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
            getRowId={row => row.idIns}
            disableRowSelectionOnClick
            sx={{ '& .MuiDataGrid-columnHeaders': { borderRadius: 0 } }}
            {...serverGridProps}
          />
        </Card>
      </Grid>

      <ConditionImportResultDialog
        open={Boolean(importResult)}
        result={importResult}
        title='Inspection import result'
        onClose={() => setImportResult(null)}
      />

      <InspectionDrawer
        open={drawerOpen}
        toggle={toggleDrawer}
        inspection={selected}
        fleetUnitId={dialogUnit?.id ? Number(dialogUnit.id) : Number(fleetUnitId) || 0}
        fleetModelId={dialogUnit?.model_id}
        inspectionType={null}
        latestHmUnit={dialogUnit?.latest_hm_unit ?? null}
        unitOptions={equipments}
        unitNo={dialogUnit?.unit_no ?? selected?.unitNo ?? null}
        onUnitChange={handleDialogUnitChange}
        onSaved={reload}
      />

      <DeleteConfirmDialog
        open={Boolean(deleteTarget)}
        title='Delete Inspection?'
        message={
          deleteTarget
            ? `Are you sure you want to delete this ${deleteTypeLabel} inspection for ${
                deleteTarget.commod?.comp?.compDesc ?? 'this component'
              }? This will recalculate condition ratings.`
            : ''
        }
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />

      <InspectionPhotosDialog
        open={Boolean(photosTarget)}
        onClose={() => setPhotosTarget(null)}
        inspectionId={photosTarget?.idIns}
        initialAttachments={photosTarget?.attachments ?? null}
        title={
          photosTarget ? `Photos — ${photosTarget.commod?.comp?.compDesc ?? 'Inspection'}` : 'Inspection photos'
        }
      />
    </Grid>
  )
}

InspectionListPage.authGuard = true

export default InspectionListPage
