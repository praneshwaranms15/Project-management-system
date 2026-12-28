import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Grid, TextField, Button, MenuItem,
  LinearProgress, List, ListItem, ListItemText, Checkbox, Divider, Avatar,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';
import { taskService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import LoadingScreen from '../../components/common/LoadingScreen';

const TaskDetail = () => {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [comment, setComment] = useState('');
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState(0);
  const [completionNotes, setCompletionNotes] = useState('');
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    const { data } = await taskService.getOne(id);
    setTask(data.data);
    setStatus(data.data.status);
    setProgress(data.data.progress);
    setCompletionNotes(data.data.completionNotes || '');
  };

  useEffect(() => { load(); }, [id]);

  const updateTask = async () => {
    try {
      const formData = new FormData();
      formData.append('status', status);
      formData.append('progress', progress);
      if (completionNotes) formData.append('completionNotes', completionNotes);
      await taskService.update(id, formData);
      enqueueSnackbar('Task updated', { variant: 'success' });
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed', { variant: 'error' });
    }
  };

  const addComment = async () => {
    if (!comment.trim()) return;
    await taskService.addComment(id, comment);
    setComment('');
    load();
  };

  const addSubtask = async () => {
    if (!subtaskTitle.trim()) return;
    await taskService.createSubTask(id, subtaskTitle);
    setSubtaskTitle('');
    load();
  };

  const toggleSubtask = async (st) => {
    await taskService.updateSubTask(st._id, { isCompleted: !st.isCompleted });
    load();
  };

  if (!task) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={task.name}
        breadcrumbs={[{ label: 'Tasks', to: '/tasks' }, { label: task.name }]}
      />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Box display="flex" gap={1} mb={2}>
                <StatusChip status={task.status} />
                <StatusChip status={task.priority} />
              </Box>
              <Typography variant="body1" paragraph>{task.description || 'No description'}</Typography>
              <Typography variant="body2" color="text.secondary">
                Project: {task.project?.name || '—'} · Assigned: {task.assignedTo?.name || '—'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {task.startDate && `Start: ${dayjs(task.startDate).format('MMM D, YYYY')}`}
                {task.endDate && ` · End: ${dayjs(task.endDate).format('MMM D, YYYY')}`}
              </Typography>
              <Box mt={2}>
                <Typography variant="body2" gutterBottom>Progress: {task.progress}%</Typography>
                <LinearProgress variant="determinate" value={task.progress} sx={{ height: 8, borderRadius: 4 }} />
              </Box>
            </CardContent>
          </Card>

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Update Task</Typography>
              <TextField fullWidth select label="Status" margin="normal" value={status} onChange={(e) => setStatus(e.target.value)}>
                {['pending', 'in_progress', 'testing', 'completed', 'blocked'].map((s) => (
                  <MenuItem key={s} value={s}>{s.replace(/_/g, ' ')}</MenuItem>
                ))}
              </TextField>
              <TextField fullWidth label="Progress %" type="number" margin="normal"
                value={progress} onChange={(e) => setProgress(Number(e.target.value))}
                inputProps={{ min: 0, max: 100 }} />
              <TextField fullWidth label="Completion Notes" margin="normal" multiline rows={2}
                value={completionNotes} onChange={(e) => setCompletionNotes(e.target.value)} />
              <Button variant="contained" onClick={updateTask} sx={{ mt: 1 }}>Save Changes</Button>
            </CardContent>
          </Card>

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Subtasks / Checklist</Typography>
              <List dense>
                {task.subtasks?.map((st) => (
                  <ListItem key={st._id} disableGutters>
                    <Checkbox checked={st.isCompleted} onChange={() => toggleSubtask(st)} />
                    <ListItemText
                      primary={st.title}
                      sx={{ textDecoration: st.isCompleted ? 'line-through' : 'none' }}
                    />
                  </ListItem>
                ))}
              </List>
              <Box display="flex" gap={1} mt={1}>
                <TextField size="small" fullWidth placeholder="New subtask"
                  value={subtaskTitle} onChange={(e) => setSubtaskTitle(e.target.value)} />
                <Button variant="outlined" onClick={addSubtask}>Add</Button>
              </Box>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Comments</Typography>
              {task.comments?.map((c) => (
                <Box key={c._id} display="flex" gap={1.5} mb={2}>
                  <Avatar sx={{ width: 32, height: 32 }}>{c.author?.name?.[0]}</Avatar>
                  <Box>
                    <Typography variant="body2" fontWeight={600}>
                      {c.author?.name}{' '}
                      <Typography component="span" variant="caption" color="text.secondary">
                        {dayjs(c.createdAt).format('MMM D, h:mm A')}
                      </Typography>
                    </Typography>
                    <Typography variant="body2">{c.content}</Typography>
                  </Box>
                </Box>
              ))}
              <Divider sx={{ my: 2 }} />
              <Box display="flex" gap={1}>
                <TextField size="small" fullWidth placeholder="Add a comment..."
                  value={comment} onChange={(e) => setComment(e.target.value)} />
                <Button variant="contained" onClick={addComment}>Post</Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Details</Typography>
              <Typography variant="body2">Created by: {task.createdBy?.name}</Typography>
              <Typography variant="body2">Updated by: {task.updatedBy?.name || '—'}</Typography>
              <Typography variant="body2">Created: {dayjs(task.createdAt).format('MMM D, YYYY')}</Typography>
              <Typography variant="body2">Modified: {dayjs(task.updatedAt).format('MMM D, YYYY')}</Typography>
              <Typography variant="body2">Est. Hours: {task.estimatedHours}</Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Activity Log</Typography>
              <List dense>
                {task.activityLog?.slice().reverse().map((a, i) => (
                  <ListItem key={i} disableGutters>
                    <ListItemText
                      primary={a.details || a.action}
                      secondary={`${a.performedBy?.name || ''} · ${dayjs(a.timestamp).format('MMM D, h:mm A')}`}
                      primaryTypographyProps={{ variant: 'body2' }}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default TaskDetail;
