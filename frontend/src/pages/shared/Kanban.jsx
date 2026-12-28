import { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, Chip, Avatar, Paper,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import { taskService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import LoadingScreen from '../../components/common/LoadingScreen';

const COLUMNS = [
  { id: 'pending', label: 'To Do', color: '#8BA3B8' },
  { id: 'in_progress', label: 'In Progress', color: '#2B6CB0' },
  { id: 'testing', label: 'Testing', color: '#1A4F9C' },
  { id: 'completed', label: 'Done', color: '#00A8C5' },
  { id: 'blocked', label: 'Blocked', color: '#F87168' },
];

const Kanban = () => {
  const { user } = useSelector((s) => s.auth);
  const isAdmin = user?.role === 'admin';
  const [columns, setColumns] = useState({});
  const [loading, setLoading] = useState(true);
  const [dragItem, setDragItem] = useState(null);
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await taskService.getKanban();
      setColumns(data.data);
    } catch {
      enqueueSnackbar('Failed to load board', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDrop = async (status) => {
    if (!dragItem || dragItem.status === status) return;
    try {
      const formData = new FormData();
      formData.append('status', status);
      await taskService.update(dragItem._id, formData);
      enqueueSnackbar('Task status updated', { variant: 'success' });
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to move task', { variant: 'error' });
    }
    setDragItem(null);
  };

  if (loading) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={isAdmin ? 'Kanban Board' : 'My Kanban Board'}
        breadcrumbs={[{ label: 'Kanban' }]}
      />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {isAdmin
          ? 'Drag cards horizontally across columns to update status.'
          : 'Update status for tasks assigned to you. Drag cards across columns.'}
      </Typography>

      {/* Horizontal scroll kanban */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          gap: 2,
          overflowX: 'auto',
          overflowY: 'hidden',
          pb: 2,
          minHeight: 'calc(100vh - 220px)',
          alignItems: 'stretch',
        }}
      >
        {COLUMNS.map((col) => (
          <Paper
            key={col.id}
            elevation={0}
            sx={{
              minWidth: 300,
              width: 300,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              borderTop: `3px solid ${col.color}`,
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(col.id)}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 1.5,
                py: 1.25,
                borderBottom: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: col.color }} />
              <Typography sx={{ fontWeight: 700, fontSize: 13, flex: 1 }}>
                {col.label}
              </Typography>
              <Chip
                label={columns[col.id]?.length || 0}
                size="small"
                sx={{ height: 22, fontSize: 11, bgcolor: 'action.hover' }}
              />
            </Box>

            <Box sx={{ flex: 1, overflowY: 'auto', p: 1.25, minHeight: 400 }}>
              {(columns[col.id] || []).map((task) => (
                <Card
                  key={task._id}
                  draggable
                  onDragStart={() => setDragItem(task)}
                  onClick={() => navigate(`/tasks/${task._id}`)}
                  sx={{
                    mb: 1.25,
                    cursor: 'grab',
                    bgcolor: 'background.default',
                    border: '1px solid',
                    borderColor: 'divider',
                    '&:hover': { borderColor: 'primary.main' },
                    '&:active': { cursor: 'grabbing' },
                  }}
                >
                  <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                      {task.name}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Chip
                        label={task.priority}
                        size="small"
                        sx={{ height: 20, fontSize: 10, textTransform: 'capitalize' }}
                      />
                      {isAdmin && task.assignedTo && (
                        <Avatar sx={{ width: 24, height: 24, fontSize: 11, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
                          {task.assignedTo.name?.[0]}
                        </Avatar>
                      )}
                    </Box>
                    <Box
                      sx={{
                        mt: 1,
                        height: 4,
                        borderRadius: 2,
                        bgcolor: 'action.hover',
                        overflow: 'hidden',
                      }}
                    >
                      <Box
                        sx={{
                          height: '100%',
                          width: `${task.progress || 0}%`,
                          bgcolor: 'primary.main',
                        }}
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      {task.progress || 0}%
                    </Typography>
                  </CardContent>
                </Card>
              ))}
              {!(columns[col.id]?.length) && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block', textAlign: 'center', py: 4 }}
                >
                  Drop tasks here
                </Typography>
              )}
            </Box>
          </Paper>
        ))}
      </Box>
    </Box>
  );
};

export default Kanban;
