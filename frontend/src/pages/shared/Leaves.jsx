import { useEffect, useState } from 'react';
import {
  Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Grid, Card, CardContent, Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import { leaveService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusChip from '../../components/common/StatusChip';
import LoadingScreen from '../../components/common/LoadingScreen';

const Leaves = () => {
  const { user } = useSelector((s) => s.auth);
  const isAdmin = user?.role === 'admin';
  const [leaves, setLeaves] = useState([]);
  const [stats, setStats] = useState({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    setLoading(true);
    try {
      const params = { page: page + 1, limit: 10 };
      const [leavesRes, statsRes] = await Promise.all([
        isAdmin ? leaveService.getAll(params) : leaveService.getMy(params),
        leaveService.getStats(),
      ]);
      setLeaves(leavesRes.data.data);
      setTotal(leavesRes.data.pagination?.total || 0);
      setStats(statsRes.data.data);
    } catch {
      enqueueSnackbar('Failed to load leaves', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const onApply = async (data) => {
    try {
      await leaveService.apply(data);
      enqueueSnackbar('Leave applied successfully', { variant: 'success' });
      setOpen(false);
      reset();
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed', { variant: 'error' });
    }
  };

  const onReview = async (status) => {
    try {
      await leaveService.review(reviewOpen._id, { status, reviewNotes });
      enqueueSnackbar(`Leave ${status}`, { variant: 'success' });
      setReviewOpen(null);
      setReviewNotes('');
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed', { variant: 'error' });
    }
  };

  const columns = [
    ...(isAdmin ? [{ id: 'employee', label: 'Employee', render: (r) => r.employee?.name }] : []),
    { id: 'leaveType', label: 'Type', render: (r) => r.leaveType?.toUpperCase() },
    { id: 'fromDate', label: 'From', render: (r) => dayjs(r.fromDate).format('MMM D, YYYY') },
    { id: 'toDate', label: 'To', render: (r) => dayjs(r.toDate).format('MMM D, YYYY') },
    { id: 'days', label: 'Days' },
    { id: 'reason', label: 'Reason', render: (r) => r.reason?.substring(0, 40) },
    { id: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
    ...(isAdmin
      ? [{
          id: 'actions',
          label: 'Actions',
          render: (r) =>
            r.status === 'pending' ? (
              <Button size="small" onClick={() => setReviewOpen(r)}>Review</Button>
            ) : null,
        }]
      : []),
  ];

  if (loading && !leaves.length) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title="Leave Management"
        breadcrumbs={[{ label: 'Leaves' }]}
        action={
          !isAdmin && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
              Apply Leave
            </Button>
          )
        }
      />

      <Grid container spacing={2} mb={3}>
        {[
          { label: 'Pending', value: stats.pending, color: 'warning.main' },
          { label: 'Approved', value: stats.approved, color: 'success.main' },
          { label: 'Rejected', value: stats.rejected, color: 'error.main' },
        ].map((s) => (
          <Grid size={{ xs: 12, sm: 4 }} key={s.label}>
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary">{s.label}</Typography>
                <Typography variant="h4" fontWeight={700} color={s.color}>{s.value || 0}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {!isAdmin && stats.leaveBalance && (
        <Box display="flex" gap={2} mb={3} flexWrap="wrap">
          {Object.entries(stats.leaveBalance).map(([k, v]) => (
            <Card key={k} sx={{ px: 2, py: 1 }}>
              <Typography variant="caption" textTransform="capitalize">{k}</Typography>
              <Typography fontWeight={700}>{v} days</Typography>
            </Card>
          ))}
        </Box>
      )}

      <DataTable
        columns={columns}
        rows={leaves}
        page={page}
        rowsPerPage={10}
        total={total}
        onPageChange={setPage}
      />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onApply)}>
          <DialogTitle>Apply Leave</DialogTitle>
          <DialogContent>
            <TextField fullWidth select label="Leave Type" margin="normal" defaultValue="casual"
              {...register('leaveType', { required: true })}>
              {['casual', 'sick', 'permission', 'wfh'].map((t) => (
                <MenuItem key={t} value={t}>{t.toUpperCase()}</MenuItem>
              ))}
            </TextField>
            <TextField fullWidth label="From Date" type="date" margin="normal"
              InputLabelProps={{ shrink: true }}
              {...register('fromDate', { required: true })}
              error={!!errors.fromDate} />
            <TextField fullWidth label="To Date" type="date" margin="normal"
              InputLabelProps={{ shrink: true }}
              {...register('toDate', { required: true })} />
            <TextField fullWidth label="Reason" margin="normal" multiline rows={3}
              {...register('reason', { required: true })} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Submit</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={!!reviewOpen} onClose={() => setReviewOpen(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Review Leave Request</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            {reviewOpen?.employee?.name} — {reviewOpen?.leaveType} ({reviewOpen?.days} days)
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>{reviewOpen?.reason}</Typography>
          <TextField fullWidth label="Review Notes" multiline rows={2}
            value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewOpen(null)}>Cancel</Button>
          <Button color="error" variant="outlined" onClick={() => onReview('rejected')}>Reject</Button>
          <Button color="success" variant="contained" onClick={() => onReview('approved')}>Approve</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Leaves;
