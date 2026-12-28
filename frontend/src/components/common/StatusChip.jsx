import { Chip } from '@mui/material';

const colorMap = {
  pending: 'warning',
  in_progress: 'info',
  testing: 'secondary',
  completed: 'success',
  blocked: 'error',
  approved: 'success',
  rejected: 'error',
  present: 'success',
  half_day: 'warning',
  absent: 'error',
  weekend: 'default',
  holiday: 'info',
  active: 'success',
  planning: 'info',
  on_hold: 'warning',
  cancelled: 'error',
  low: 'default',
  medium: 'info',
  high: 'warning',
  critical: 'error',
};

const StatusChip = ({ status, label }) => (
  <Chip
    label={label || (status || '').replace(/_/g, ' ')}
    color={colorMap[status] || 'default'}
    size="small"
    sx={{ textTransform: 'capitalize' }}
  />
);

export default StatusChip;
