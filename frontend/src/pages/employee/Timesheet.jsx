import { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, TextField, Button, Typography, MenuItem, Grid,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';
import { extraService, taskService, projectService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';

const Timesheet = () => {
  const [entries, setEntries] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({ date: dayjs().format('YYYY-MM-DD'), hours: '', description: '', task: '', project: '' });
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    const [ts, t, p] = await Promise.all([
      extraService.getTimesheets(),
      taskService.getAll({ limit: 50 }),
      projectService.getAll({ limit: 50 }),
    ]);
    setEntries(ts.data.data);
    setTasks(t.data.data);
    setProjects(p.data.data);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      await extraService.createTimesheet({
        ...form,
        hours: Number(form.hours),
        task: form.task || undefined,
        project: form.project || undefined,
      });
      enqueueSnackbar('Timesheet entry added', { variant: 'success' });
      setForm({ ...form, hours: '', description: '' });
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed', { variant: 'error' });
    }
  };

  const totalHours = entries.reduce((s, e) => s + (e.hours || 0), 0);

  const columns = [
    { id: 'date', label: 'Date', render: (r) => dayjs(r.date).format('MMM D, YYYY') },
    { id: 'task', label: 'Task', render: (r) => r.task?.name || '—' },
    { id: 'project', label: 'Project', render: (r) => r.project?.name || '—' },
    { id: 'hours', label: 'Hours' },
    { id: 'description', label: 'Description' },
  ];

  return (
    <Box>
      <PageHeader title="Timesheet" breadcrumbs={[{ label: 'Timesheet' }]} />

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Log Hours</Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField fullWidth type="date" label="Date" InputLabelProps={{ shrink: true }}
                value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField fullWidth type="number" label="Hours" value={form.hours}
                onChange={(e) => setForm({ ...form, hours: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField fullWidth select label="Task" value={form.task}
                onChange={(e) => setForm({ ...form, task: e.target.value })}>
                <MenuItem value="">None</MenuItem>
                {tasks.map((t) => <MenuItem key={t._id} value={t._id}>{t.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField fullWidth select label="Project" value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}>
                <MenuItem value="">None</MenuItem>
                {projects.map((p) => <MenuItem key={p._id} value={p._id}>{p.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField fullWidth label="Description" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Grid>
          </Grid>
          <Button variant="contained" onClick={save} sx={{ mt: 2 }}>Add Entry</Button>
        </CardContent>
      </Card>

      <Typography variant="subtitle1" mb={1} fontWeight={600}>
        Total Hours Logged: {totalHours}h
      </Typography>
      <DataTable columns={columns} rows={entries} />
    </Box>
  );
};

export default Timesheet;
