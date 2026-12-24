// ** React Imports
import { useCallback, useEffect, useMemo, useState } from 'react'

// ** Next Imports
import { useRouter } from 'next/router'

// ** MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'

// ** Third Party Imports
import toast from 'react-hot-toast'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Custom Components Imports
import DeleteConfirmDialog from 'src/@core/components/delete-confirm-dialog'
import PageHeader from 'src/@core/components/page-header'
import TableRowActions from 'src/@core/components/table-row-actions'

// ** Utils
import arkaApi from 'src/utils/arka-api'
import { apiPath } from 'src/utils/base-path'
import { submitConditionImport } from 'src/utils/condition-import'
import { filterUnitsByScope } from 'src/utils/project-scope'
import { unwrapListPayload } from 'src/utils/unwrap-list-payload'

// ** View Components
import ConditionImportResultDialog from 'src/views/pcr/condition/ConditionImportResultDialog'
import InspectionDrawer from 'src/views/pcr/inspections/InspectionDrawer'
import InspectionFilters from 'src/views/pcr/inspections/InspectionFilters'
import InspectionPhotosDialog from 'src/views/pcr/inspections/InspectionPhotosDialog'
import { extractModelComponents, toComponentSelectOptions } from 'src/views/pcr/inspections/componentOptions'
import { buildInspectionActions } from 'src/views/pcr/inspections/inspectionRowActions'
import {
  getInspectionTypeBySlug,
  INSPECTION_TYPE_LABELS,
  isAllInspectionsSlug
} from 'src/views/pcr/inspections/inspectionMeta'
import SosRatingChip from 'src/views/pcr/forecasts/SosRatingChip'
import { SapDocumentBadge } from 'src/views/pcr/sap'

// ** Hooks
import { useAuth } from 'src/hooks/useAuth'
import useCan from 'src/hooks/useCan'

const formatDate = value => (value ? String(value).slice(0, 10) : '—')

const EquipmentInspectionPage = () => {
  const router = useRouter()
  const { can } = useCan()
  const { user } = useAuth()
  const { fleetId, typeSlug } = router.query

  const isAllTypes = isAllInspectionsSlug(typeSlug)
  const typeMeta = isAllTypes ? null : getInspectionTypeBySlug(typeSlug)

  const canEdit = can('inspections.update')
  const canCreate = can('inspections.create')
  const canDelete = can('inspections.delete')

  const [equipment, setEquipment] = useState(null)
  const [componentOptions, setComponentOptions] = useState([])
  const [hasComponents, setHasComponents] = useState(false)
  const [rows, setRows] = useState([])
  const [rowCount, setRowCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [ratingFilter, setRatingFilter] = useState('')
  const [componentFilter, setComponentFilter] = useState('')
  const [woNoFilter, setWoNoFilter] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [dialogUnit, setDialogUnit] = useState(null)
  const [unitOptions, setUnitOptions] = useState([])
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [importResult, setImportResult] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [photosTarget, setPhotosTarget] = useState(null)
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 })

  const pageTitle = isAllTypes ? 'All Types' : typeMeta?.label ?? typeSlug

  const fetchData = useCallback(async () => {
    if (!fleetId || (!isAllTypes && !typeMeta)) return

    setLoading(true)
    try {
      const params = {
        fleetUnitId: fleetId,
        page: paginationModel.page,
        pageSize: paginationModel.pageSize
      }
      if (typeMeta?.code) params.type = typeMeta.code
      if (ratingFilter) params.rating = ratingFilter
      if (componentFilter) params.idMod = componentFilter
      if (woNoFilter) params.woNo = woNoFilter

      const [equipmentRes, inspectionRes] = await Promise.all([
        arkaApi.get(`/fleet/units/${fleetId}`),
        arkaApi.get('/inspections', { params })
      ])

      const equipmentData = equipmentRes.data
      setEquipment(equipmentData)

      if (equipmentData?.model_id) {
        arkaApi
          .get('/model-components', { params: { fleetModelId: equipmentData.model_id } })
          .then(res => {
            const items = extractModelComponents(res.data)
            setComponentOptions(toComponentSelectOptions(items))
            setHasComponents(items.length > 0)
          })
          .catch(() => {
            setComponentOptions([])
            setHasComponents(false)
          })
      } else {
        setComponentOptions([])
        setHasComponents(false)
      }

      const payload = inspectionRes.data
      if (payload && Array.isArray(payload.rows)) {
        setRows(payload.rows)
        setRowCount(payload.total ?? payload.rows.length)
      } else {
        const list = Array.isArray(payload) ? payload : []
        setRows(list)
        setRowCount(list.length)
      }
    } catch (error) {
      toast.error('Failed to load inspection records')
    } finally {
      setLoading(false)
    }
  }, [fleetId, isAllTypes, typeMeta, ratingFilter, componentFilter, woNoFilter, paginationModel.page, paginationModel.pageSize])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    arkaApi
      .get('/fleet/units')
      .then(res => setUnitOptions(filterUnitsByScope(unwrapListPayload(res.data), user)))
      .catch(() => setUnitOptions([]))
  }, [user])

  useEffect(() => {
    setPaginationModel(prev => ({ ...prev, page: 0 }))
  }, [ratingFilter, componentFilter, woNoFilter, typeSlug])

  const handleExport = async () => {
    const params = new URLSearchParams({ fleetUnitId: String(fleetId) })
    if (typeMeta?.code) params.set('type', typeMeta.code)
    if (ratingFilter) params.set('rating', ratingFilter)
    if (componentFilter) params.set('idMod', componentFilter)
    if (woNoFilter) params.set('woNo', woNoFilter)

    const response = await fetch(apiPath(`/exports/inspections?${params}`))
    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = isAllTypes ? `inspection-all-${fleetId}.xlsx` : `inspection-${typeSlug}-${fleetId}.xlsx`
    link.click()
    window.URL.revokeObjectURL(url)
  }

  const handleImport = async event => {
    const file = event.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    formData.append('fleetUnitId', fleetId)
    if (typeMeta?.code) formData.append('type', typeMeta.code)

    try {
      await submitConditionImport({
        url: '/imports/inspections',
        formData,
        noun: 'inspection record(s)',
        reload: fetchData,
        showResult: setImportResult,
        toast
      })
    } finally {
      event.target.value = ''
    }
  }

  const handleRowAction = useCallback(
    async (action, row) => {
      try {
        if (action === 'edit') {
          const { data } = await arkaApi.get(`/inspections/${row.idIns}`)
          setSelected(data)
          setDialogUnit(equipment)
          setDrawerOpen(true)

          return
        }

        if (action === 'delete') {
          setDeleteTarget(row)

          return
        }

        fetchData()
      } catch (error) {
        toast.error(error.response?.data?.error ?? 'Action failed')
      }
    },
    [fetchData, equipment]
  )

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return

    setDeleting(true)
    try {
      await arkaApi.delete(`/inspections/${deleteTarget.idIns}`)
      toast.success('Inspection deleted')
      setDeleteTarget(null)
      fetchData()
    } catch (error) {
      toast.error(error.response?.data?.error ?? 'Delete failed')
    } finally {
      setDeleting(false)
    }
  }

  const handleTypeChange = slug => {
    router.push(`/units/${fleetId}/inspections/${slug}`)
  }

  const toggleDrawer = () => {
    setDrawerOpen(prev => !prev)
    if (drawerOpen) {
      setSelected(null)
      setDialogUnit(null)
    }
  }

  const openAddDrawer = () => {
    setSelected(null)
    setDialogUnit(null)
    setDrawerOpen(true)
  }

  const handleDialogUnitChange = async unitId => {
    if (!unitId) return

    try {
      const { data } = await arkaApi.get(`/fleet/units/${unitId}`)
      setDialogUnit(data)
    } catch (error) {
      toast.error(error.response?.data?.error ?? 'Failed to load unit')
    }
  }

  const columns = useMemo(() => {
    const base = []

    if (isAllTypes) {
      base.push({
        flex: 0.12,
        minWidth: 110,
        field: 'type',
        headerName: 'Type',
        valueGetter: ({ row }) => INSPECTION_TYPE_LABELS[row.type] ?? row.type ?? '—'
      })
    }

    base.push(
      {
        flex: 0.16,
        minWidth: 140,
        field: 'compDesc',
        headerName: 'Component',
        valueGetter: ({ row }) => row.commod?.comp?.compDesc ?? '—'
      },
      {
        flex: 0.1,
        minWidth: 100,
        field: 'insDate',
        headerName: 'Date',
        valueFormatter: ({ value }) => formatDate(value)
      },
      {
        flex: 0.1,
        minWidth: 90,
        field: 'insHm',
        headerName: 'HM',
        valueFormatter: ({ value }) =>
          value !== null && value !== undefined && value !== '' ? Number(value).toLocaleString() : '—'
      },
      {
        flex: 0.1,
        minWidth: 80,
        field: 'rating',
        headerName: 'Rating',
        renderCell: ({ row }) => <SosRatingChip rating={row.rating} />
      },
      {
        flex: 0.14,
        minWidth: 130,
        field: 'woNo',
        headerName: 'WO No.',
        renderCell: ({ row }) => <SapDocumentBadge type='wo' docNum={row.woNo} />
      },
      {
        flex: 0.12,
        minWidth: 110,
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
              onClick={e => {
                e.stopPropagation()
                setPhotosTarget(row)
              }}
              sx={{ minWidth: 0, px: 1 }}
            >
              View ({count})
            </Button>
          )
        }
      },
      {
        flex: 0.3,
        minWidth: 420,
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
    )

    return base
  }, [isAllTypes, canEdit, canDelete, handleRowAction])

  if (!fleetId || !typeSlug) return null

  if (!isAllTypes && !typeMeta) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Typography color='error'>Unknown inspection type: {typeSlug}</Typography>
        </Grid>
      </Grid>
    )
  }

  const deleteTypeLabel =
    INSPECTION_TYPE_LABELS[deleteTarget?.type] ?? deleteTarget?.type ?? typeMeta?.label ?? 'inspection'

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant='tonal'
            color='secondary'
            startIcon={<Icon icon='tabler:arrow-left' />}
            onClick={() => router.push(`/units/${fleetId}?tab=inspection`)}
          >
            Back
          </Button>
          <PageHeader
            title={<Typography variant='h4'>Inspection / {pageTitle}</Typography>}
            subtitle={
              <Typography sx={{ color: 'text.secondary' }}>
                {equipment?.unit_no ?? fleetId} — {equipment?.description ?? ''}
              </Typography>
            }
          />
        </Box>
      </Grid>
      <Grid item xs={12}>
        <Card>
          <Box sx={{ py: 4, px: 6, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <InspectionFilters
              typeSlug={typeSlug}
              ratingFilter={ratingFilter}
              componentFilter={componentFilter}
              woNoFilter={woNoFilter}
              componentOptions={componentOptions}
              onTypeChange={handleTypeChange}
              onRatingChange={setRatingFilter}
              onComponentChange={setComponentFilter}
              onWoNoChange={setWoNoFilter}
            />
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <Button variant='tonal' color='secondary' onClick={handleExport}>
                Export Excel
              </Button>
              {canCreate ? (
                <Button component='label' variant='tonal' color='secondary'>
                  Import Excel
                  <input hidden type='file' accept='.xlsx' onChange={handleImport} />
                </Button>
              ) : null}
              {canCreate && hasComponents ? (
                <Button variant='contained' startIcon={<Icon icon='tabler:plus' />} onClick={openAddDrawer}>
                  Add Inspection
                </Button>
              ) : null}
            </Box>
          </Box>
          <DataGrid
            autoHeight
            sx={{ '& .MuiDataGrid-columnHeaders': { borderRadius: 0 } }}
            rows={rows}
            rowCount={rowCount}
            columns={columns}
            loading={loading}
            getRowId={row => row.idIns}
            disableRowSelectionOnClick
            pageSizeOptions={[10, 25, 50]}
            paginationModel={paginationModel}
            onPaginationModelChange={setPaginationModel}
            paginationMode='server'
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
        fleetUnitId={dialogUnit?.id ? Number(dialogUnit.id) : Number(fleetId)}
        fleetModelId={dialogUnit?.model_id ?? equipment?.model_id}
        inspectionType={typeMeta?.code ?? null}
        latestHmUnit={dialogUnit?.latest_hm_unit ?? equipment?.latest_hm_unit ?? null}
        unitOptions={selected ? unitOptions : null}
        unitNo={dialogUnit?.unit_no ?? equipment?.unit_no ?? selected?.unitNo ?? null}
        onUnitChange={selected ? handleDialogUnitChange : null}
        onSaved={fetchData}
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
          photosTarget
            ? `Photos — ${photosTarget.commod?.comp?.compDesc ?? 'Inspection'}`
            : 'Inspection photos'
        }
      />
    </Grid>
  )
}

EquipmentInspectionPage.authGuard = true

export default EquipmentInspectionPage
