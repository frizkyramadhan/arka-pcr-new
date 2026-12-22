/**
 * Report list toolbar — search, project/unit/component cascade filters, export.
 * Halaman operasional SOS/Inspection menampilkan Export + Add di baris aksi kanan bawah filter.
 */
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CardContent from '@mui/material/CardContent'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'

import Icon from 'src/@core/components/icon'
import CustomTextField from 'src/@core/components/mui/text-field'
import SearchableSelect from 'src/@core/components/mui/searchable-select'

const filterFieldSx = {
  '& .MuiInputLabel-root': {
    fontSize: '0.8125rem',
    color: 'text.secondary'
  }
}

const ReportTableHeader = ({
  search,
  onSearchChange,
  searchPlaceholder = 'Search unit, component, WO no…',
  showProjectFilter,
  projects,
  projectCode,
  onProjectChange,
  equipments,
  fleetUnitId,
  onUnitChange,
  componentOptions,
  idMod,
  onComponentChange,
  onExport,
  onImport,
  onRefresh,
  refreshing = false,
  hideComponentFilter = false,
  showExport = true,
  showImport = false,
  onAdd,
  addLabel = 'Add',
  showAdd = false,
  children
}) => {
  const showActionBar = Boolean(onAdd)

  return (
    <Box>
      <CardContent>
        <Typography variant='body2' sx={{ mb: 4, fontWeight: 600, color: 'text.primary' }}>
          Search Filters
        </Typography>
        <Grid container spacing={3} alignItems='flex-end'>
          <Grid item xs={12} md={4} lg={3}>
            <CustomTextField
              fullWidth
              size='small'
              label='Search'
              placeholder={searchPlaceholder}
              value={search}
              onChange={e => onSearchChange(e.target.value)}
              InputProps={{
                startAdornment: (
                  <Box sx={{ mr: 1.5, display: 'flex', color: 'text.secondary' }}>
                    <Icon fontSize='1.125rem' icon='tabler:search' />
                  </Box>
                )
              }}
              sx={filterFieldSx}
            />
          </Grid>
          {showProjectFilter ? (
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <SearchableSelect
                size='small'
                label='Project'
                value={projectCode}
                onChange={e => onProjectChange(e.target.value)}
                placeholder='Search project…'
                options={[
                  { value: '', label: 'All projects' },
                  ...projects.map(project => ({
                    value: project.project_code,
                    label: `${project.project_code}${project.bowheer ? ` — ${project.bowheer}` : ''}`
                  }))
                ]}
                sx={filterFieldSx}
              />
            </Grid>
          ) : null}
          <Grid item xs={12} sm={6} md={4} lg={2}>
            <SearchableSelect
              size='small'
              label='Unit'
              value={fleetUnitId}
              onChange={e => onUnitChange(e.target.value)}
              placeholder='Search unit…'
              options={[
                { value: '', label: 'All units' },
                ...equipments.map(unit => ({
                  value: String(unit.id),
                  label: `${unit.unit_no}${unit.description ? ` — ${unit.description}` : ''}`
                }))
              ]}
              sx={filterFieldSx}
            />
          </Grid>
          {!hideComponentFilter ? (
            <Grid item xs={12} sm={6} md={4} lg={2}>
              <SearchableSelect
                size='small'
                label='Model / Component'
                value={idMod}
                onChange={e => onComponentChange(e.target.value)}
                disabled={Boolean(fleetUnitId) && componentOptions.length === 0}
                placeholder='Search component…'
                options={[
                  { value: '', label: 'All components' },
                  ...componentOptions.map(option => ({
                    value: String(option.idMod),
                    label: option.label
                  }))
                ]}
                sx={filterFieldSx}
              />
            </Grid>
          ) : null}
          {children}
          {!showActionBar ? (
            <Grid
              item
              xs={12}
              sm={6}
              md={4}
              lg={onRefresh ? 4 : 2}
              sx={{ ml: { lg: 'auto' }, display: 'flex', gap: 2, flexWrap: 'wrap' }}
            >
              {onRefresh ? (
                <Button
                  variant='tonal'
                  color='secondary'
                  startIcon={<Icon icon='tabler:refresh' />}
                  onClick={onRefresh}
                  disabled={refreshing}
                  sx={{ flex: 1, minWidth: 120 }}
                >
                  {refreshing ? 'Refreshing…' : 'Refresh'}
                </Button>
              ) : null}
              {showExport ? (
                <Button
                  variant='tonal'
                  startIcon={<Icon icon='tabler:download' />}
                  onClick={onExport}
                  sx={{ flex: 1, minWidth: 140 }}
                >
                  Export Excel
                </Button>
              ) : null}
            </Grid>
          ) : null}
        </Grid>
      </CardContent>
      {showActionBar ? (
        <>
          <Divider />
          <Box
            sx={{
              px: 6,
              py: 4,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 2,
              alignItems: 'center',
              justifyContent: 'flex-end'
            }}
          >
            {onRefresh ? (
              <Button
                variant='tonal'
                color='secondary'
                startIcon={<Icon icon='tabler:refresh' />}
                onClick={onRefresh}
                disabled={refreshing}
              >
                {refreshing ? 'Refreshing…' : 'Refresh'}
              </Button>
            ) : null}
            {showExport ? (
              <Button variant='tonal' color='secondary' startIcon={<Icon icon='tabler:download' />} onClick={onExport}>
                Export Excel
              </Button>
            ) : null}
            {showImport ? (
              <Button component='label' variant='tonal' color='secondary' startIcon={<Icon icon='tabler:upload' />}>
                Import Excel
                <input hidden type='file' accept='.xlsx' onChange={onImport} />
              </Button>
            ) : null}
            {showAdd ? (
              <Button variant='contained' startIcon={<Icon icon='tabler:plus' />} onClick={onAdd}>
                {addLabel}
              </Button>
            ) : null}
          </Box>
        </>
      ) : null}
    </Box>
  )
}

export default ReportTableHeader
