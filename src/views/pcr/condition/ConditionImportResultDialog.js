/**
 * Dialog hasil import SOS/Inspection — ringkasan plus setiap error lengkap per baris.
 */
import Alert from '@mui/material/Alert'
import AlertTitle from '@mui/material/AlertTitle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'

import Icon from 'src/@core/components/icon'
import { conditionImportMessage, downloadConditionImportErrors } from 'src/utils/condition-import'

const displayValue = value => {
  if (value === null || value === undefined || value === '') return '—'

  return String(value)
}

const ConditionImportResultDialog = ({ open, result, title = 'Import result', onClose }) => {
  if (!result) return null

  const { imported = 0, updated = 0, skipped = 0, errors = [], message, failed, noun = 'record(s)' } = result
  const hasErrors = errors.length > 0
  const processed = imported + updated + skipped
  const summary = conditionImportMessage({ imported, updated, skipped }, noun)

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='lg' scroll='paper'>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Icon
          icon={failed && !processed ? 'tabler:alert-circle' : hasErrors ? 'tabler:alert-triangle' : 'tabler:circle-check'}
          fontSize='1.5rem'
        />
        {title}
      </DialogTitle>

      <DialogContent dividers>
        {failed && !processed ? (
          <Alert severity='error' sx={{ mb: hasErrors ? 4 : 0 }}>
            <AlertTitle>Import failed</AlertTitle>
            {message || 'No rows were imported. See the error list below.'}
          </Alert>
        ) : null}

        {processed > 0 ? (
          <Alert severity={hasErrors ? 'warning' : 'success'} sx={{ mb: hasErrors ? 4 : 0 }}>
            <AlertTitle>{hasErrors ? 'Import finished with errors' : 'Import finished'}</AlertTitle>
            <Typography variant='body2'>
              {summary}.
              {hasErrors ? ` ${errors.length} error(s) are listed below.` : ''}
            </Typography>
          </Alert>
        ) : null}

        {hasErrors ? (
          <Box>
            <Typography variant='h6' sx={{ mb: 3 }}>
              Error details ({errors.length})
            </Typography>
            <Box sx={{ maxHeight: 480, overflow: 'auto', border: theme => `1px solid ${theme.palette.divider}` }}>
              <Table size='small' stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Row</TableCell>
                    <TableCell>Unit No</TableCell>
                    <TableCell>Component</TableCell>
                    <TableCell>Lab No / Type</TableCell>
                    <TableCell>Column</TableCell>
                    <TableCell>Value</TableCell>
                    <TableCell>Error</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {errors.map((item, index) => (
                    <TableRow key={`${item.row}-${item.column}-${index}`}>
                      <TableCell>{item.row || '—'}</TableCell>
                      <TableCell>{displayValue(item.unitNo)}</TableCell>
                      <TableCell>{displayValue(item.component)}</TableCell>
                      <TableCell>{displayValue(item.labNo || item.type)}</TableCell>
                      <TableCell>{displayValue(item.column)}</TableCell>
                      <TableCell sx={{ wordBreak: 'break-all' }}>{displayValue(item.value)}</TableCell>
                      <TableCell sx={{ color: 'error.main' }}>{item.message}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </Box>
        ) : null}
      </DialogContent>

      <DialogActions sx={{ px: 5, py: 3 }}>
        {hasErrors ? (
          <Button
            variant='tonal'
            color='secondary'
            startIcon={<Icon icon='tabler:download' />}
            onClick={() => downloadConditionImportErrors(errors)}
          >
            Download errors
          </Button>
        ) : null}
        <Button variant='contained' onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ConditionImportResultDialog
