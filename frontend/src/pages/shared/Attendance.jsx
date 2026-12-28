import { useEffect, useState } from 'react';
import {
  Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Chip,
} from '@mui/material';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';
import { attendanceService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusChip from '../../components/common/StatusChip';
import LoadingScreen from '../../components/common/LoadingScreen';

const Attendance = () => {
  const { user } = useSelector((s) => s.auth);
  const isAdmin = user?.role === 'admin';
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [editRecord, setEditRecord] = useState(null);
  const [editForm, setEditForm] = useState({});
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    setLoading(true);
    try {
      const params = { page: page + 1, limit: rowsPerPage, sortBy: 'date', sortOrder: 'desc' };
      const { data } = isAdmin
        ? await attendanceService.getAll(params)
        : await attendanceService.getMy(params);
      setRecords(data.data);
      setTotal(data.pagination?.total || 0);
    } catch {
      enqueueSnackbar('Failed to load attendance', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, rowsPerPage]);

  const handleEdit = (record) => {
    setEditRecord(record);
    setEditForm({
      checkIn: record.checkIn ? dayjs(record.checkIn).format('YYYY-MM-DDTHH:mm') : '',
      lunchOut: record.lunchOut ? dayjs(record.lunchOut).format('YYYY-MM-DDTHH:mm') : '',
      lunchIn: record.lunchIn ? dayjs(record.lunchIn).format('YYYY-MM-DDTHH:mm') : '',
      checkOut: record.checkOut ? dayjs(record.checkOut).format('YYYY-MM-DDTHH:mm') : '',
      status: record.status,
      notes: record.notes || '',
    });
  };

  const saveEdit = async () => {
    try {
      const payload = { ...editForm };
      ['checkIn', 'lunchOut', 'lunchIn', 'checkOut'].forEach((f) => {
        if (payload[f]) payload[f] = new Date(payload[f]).toISOString();
        else delete payload[f];
      });
      await attendanceService.update(editRecord._id, payload);
      enqueueSnackbar('Attendance updated', { variant: 'success' });
      setEditRecord(null);
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Update failed', { variant: 'error' });
    }
  };

  const formatTime = (t) => (t ? dayjs(t).format('h:mm A') : '—');

  const columns = [
    ...(isAdmin
      ? [{ id: 'employee', label: 'Employee', render: (r) => r.employee?.name || '—' }]
      : []),
    { id: 'date', label: 'Date', render: (r) => dayjs(r.date).format('MMM D, YYYY') },
    { id: 'checkIn', label: 'Check In', render: (r) => formatTime(r.checkIn) },
    { id: 'lunchOut', label: 'Lunch Out', render: (r) => formatTime(r.lunchOut) },
    { id: 'lunchIn', label: 'Lunch In', render: (r) => formatTime(r.lunchIn) },
    { id: 'checkOut', label: 'Check Out', render: (r) => formatTime(r.checkOut) },
    { id: 'hours', label: 'Hours', render: (r) => `${r.totalWorkingHours || 0}h` },
    {
      id: 'status',
      label: 'Status',
      render: (r) => (
        <Box display="flex" gap={0.5}>
          <StatusChip status={r.status} />
          {r.isLate && <Chip label="Late" size="small" color="warning" />}
        </Box>
      ),
    },
    ...(isAdmin
      ? [{
          id: 'actions',
          label: 'Actions',
          render: (r) => (
            <Button size="small" onClick={() => handleEdit(r)}>Edit</Button>
          ),
        }]
      : []),
  ];

  if (loading && !records.length) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader title="Attendance" breadcrumbs={[{ label: 'Attendance' }]} />
      <DataTable
        columns={columns}
        rows={records}
        page={page}
        rowsPerPage={rowsPerPage}
        total={total}
        onPageChange={setPage}
        onRowsPerPageChange={(l) => { setRowsPerPage(l); setPage(0); }}
      />

      <Dialog open={!!editRecord} onClose={() => setEditRecord(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Attendance</DialogTitle>
        <DialogContent>
          {['checkIn', 'lunchOut', 'lunchIn', 'checkOut'].map((field) => (
            <TextField
              key={field}
              fullWidth
              label={field.replace(/([A-Z])/g, ' $1')}
              type="datetime-local"
              margin="normal"
              InputLabelProps={{ shrink: true }}
              value={editForm[field] || ''}
              onChange={(e) => setEditForm({ ...editForm, [field]: e.target.value })}
            />
          ))}
          <TextField
            fullWidth select label="Status" margin="normal"
            value={editForm.status || ''}
            onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
          >
            {['present', 'half_day', 'absent', 'weekend', 'holiday'].map((s) => (
              <MenuItem key={s} value={s}>{s.replace(/_/g, ' ')}</MenuItem>
            ))}
          </TextField>
          <TextField
            fullWidth label="Notes" margin="normal" multiline rows={2}
            value={editForm.notes || ''}
            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditRecord(null)}>Cancel</Button>
          <Button variant="contained" onClick={saveEdit}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Attendance;
