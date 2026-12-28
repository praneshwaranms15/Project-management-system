import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, LinearProgress, Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import { taskService, employeeService, projectService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusChip from '../../components/common/StatusChip';
import LoadingScreen from '../../components/common/LoadingScreen';

const Tasks = () => {
  const { user } = useSelector((s) => s.auth);
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [projects, setProjects] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { register, handleSubmit, reset } = useForm();
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    setLoading(true);
    try {
      const params = { page: page + 1, limit: 10, search, status: statusFilter || undefined };
      const { data } = await taskService.getAll(params);
      setTasks(data.data);
      setTotal(data.pagination?.total || 0);
    } catch {
      enqueueSnackbar('Failed to load tasks', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, search, statusFilter]);

  useEffect(() => {
    if (isAdmin) {
      employeeService.getAll({ limit: 100 }).then((r) => setEmployees(r.data.data));
      projectService.getAll({ limit: 100 }).then((r) => setProjects(r.data.data));
    }
  }, [isAdmin]);

  const onCreate = async (data) => {
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([k, v]) => { if (v) formData.append(k, v); });
      await taskService.create(formData);
      enqueueSnackbar('Task created', { variant: 'success' });
      setOpen(false);
      reset();
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed', { variant: 'error' });
    }
  };

  const columns = [
    {
      id: 'name',
      label: 'Task',
      render: (r) => (
        <Typography
          variant="body2"
          color="primary"
          sx={{ cursor: 'pointer', fontWeight: 600 }}
          onClick={() => navigate(`/tasks/${r._id}`)}
        >
          {r.name}
        </Typography>
      ),
    },
    { id: 'project', label: 'Project', render: (r) => r.project?.name || '—' },
    { id: 'assignedTo', label: 'Assignee', render: (r) => r.assignedTo?.name || '—' },
    { id: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
    { id: 'priority', label: 'Priority', render: (r) => <StatusChip status={r.priority} /> },
    {
      id: 'progress',
      label: 'Progress',
      render: (r) => (
        <Box sx={{ minWidth: 80 }}>
          <Typography variant="caption">{r.progress}%</Typography>
          <LinearProgress variant="determinate" value={r.progress} sx={{ borderRadius: 4 }} />
        </Box>
      ),
    },
    { id: 'endDate', label: 'Deadline', render: (r) => (r.endDate ? dayjs(r.endDate).format('MMM D') : '—') },
  ];

  if (loading && !tasks.length) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={isAdmin ? 'Tasks' : 'My Tasks'}
        breadcrumbs={[{ label: 'Tasks' }]}
        action={
          isAdmin && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
              Create Task
            </Button>
          )
        }
      />

      <Box display="flex" gap={2} mb={2}>
        <TextField
          select size="small" label="Status" value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">All</MenuItem>
          {['pending', 'in_progress', 'testing', 'completed', 'blocked'].map((s) => (
            <MenuItem key={s} value={s}>{s.replace(/_/g, ' ')}</MenuItem>
          ))}
        </TextField>
      </Box>

      <DataTable
        columns={columns}
        rows={tasks}
        page={page}
        rowsPerPage={10}
        total={total}
        onPageChange={setPage}
        search={search}
        onSearch={(v) => { setSearch(v); setPage(0); }}
      />

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onCreate)}>
          <DialogTitle>Create Task</DialogTitle>
          <DialogContent>
            <TextField fullWidth label="Task Name" margin="normal" {...register('name', { required: true })} />
            <TextField fullWidth label="Description" margin="normal" multiline rows={3} {...register('description')} />
            <TextField fullWidth select label="Project" margin="normal" defaultValue="" {...register('project')}>
              <MenuItem value="">None</MenuItem>
              {projects.map((p) => <MenuItem key={p._id} value={p._id}>{p.name}</MenuItem>)}
            </TextField>
            <TextField fullWidth select label="Assign Employee" margin="normal" defaultValue="" {...register('assignedTo')}>
              <MenuItem value="">Unassigned</MenuItem>
              {employees.map((e) => <MenuItem key={e._id} value={e._id}>{e.name}</MenuItem>)}
            </TextField>
            <TextField fullWidth select label="Priority" margin="normal" defaultValue="medium" {...register('priority')}>
              {['low', 'medium', 'high', 'critical'].map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
            </TextField>
            <TextField fullWidth label="Estimated Hours" type="number" margin="normal" {...register('estimatedHours')} />
            <TextField fullWidth label="Start Date" type="date" margin="normal" InputLabelProps={{ shrink: true }} {...register('startDate')} />
            <TextField fullWidth label="End Date" type="date" margin="normal" InputLabelProps={{ shrink: true }} {...register('endDate')} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Create</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Tasks;
