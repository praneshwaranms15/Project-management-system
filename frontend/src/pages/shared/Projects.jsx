import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Card, CardContent, Typography, Grid, LinearProgress, Chip,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import { projectService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import LoadingScreen from '../../components/common/LoadingScreen';

const Projects = () => {
  const { user } = useSelector((s) => s.auth);
  const isAdmin = user?.role === 'admin';
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { register, handleSubmit, reset } = useForm();
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    const { data } = await projectService.getAll({ limit: 50 });
    setProjects(data.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const onCreate = async (data) => {
    try {
      await projectService.create(data);
      enqueueSnackbar('Project created', { variant: 'success' });
      setOpen(false);
      reset();
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed', { variant: 'error' });
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title="Projects"
        breadcrumbs={[{ label: 'Projects' }]}
        action={
          isAdmin && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
              Create Project
            </Button>
          )
        }
      />

      <Grid container spacing={2.5}>
        {projects.map((p) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={p._id}>
            <Card
              sx={{ cursor: 'pointer', height: '100%', '&:hover': { boxShadow: 4 } }}
              onClick={() => navigate(`/projects/${p._id}`)}
            >
              <CardContent>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="h6" noWrap>{p.name}</Typography>
                  <StatusChip status={p.status} />
                </Box>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Client: {p.clientName || '—'}
                </Typography>
                <Typography variant="body2" noWrap mb={2}>
                  {p.description || 'No description'}
                </Typography>
                <Box display="flex" justifyContent="space-between" mb={0.5}>
                  <Typography variant="caption">Progress</Typography>
                  <Typography variant="caption" fontWeight={600}>{p.progress}%</Typography>
                </Box>
                <LinearProgress variant="determinate" value={p.progress} sx={{ mb: 1.5, borderRadius: 4 }} />
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <StatusChip status={p.priority} />
                  {p.deadline && (
                    <Typography variant="caption" color="text.secondary">
                      Due {dayjs(p.deadline).format('MMM D, YYYY')}
                    </Typography>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onCreate)}>
          <DialogTitle>Create Project</DialogTitle>
          <DialogContent>
            <TextField fullWidth label="Project Name" margin="normal" {...register('name', { required: true })} />
            <TextField fullWidth label="Client Name" margin="normal" {...register('clientName')} />
            <TextField fullWidth label="Description" margin="normal" multiline rows={3} {...register('description')} />
            <TextField fullWidth label="Deadline" type="date" margin="normal" InputLabelProps={{ shrink: true }} {...register('deadline')} />
            <TextField fullWidth select label="Priority" margin="normal" defaultValue="medium" {...register('priority')}>
              {['low', 'medium', 'high', 'critical'].map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
            </TextField>
            <TextField fullWidth select label="Status" margin="normal" defaultValue="planning" {...register('status')}>
              {['planning', 'active', 'on_hold', 'completed', 'cancelled'].map((s) => (
                <MenuItem key={s} value={s}>{s.replace(/_/g, ' ')}</MenuItem>
              ))}
            </TextField>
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

export default Projects;
