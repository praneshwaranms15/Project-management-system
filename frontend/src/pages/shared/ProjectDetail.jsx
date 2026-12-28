import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Grid, LinearProgress, List, ListItemButton, ListItemText, Avatar,
} from '@mui/material';
import dayjs from 'dayjs';
import { projectService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import StatusChip from '../../components/common/StatusChip';
import LoadingScreen from '../../components/common/LoadingScreen';

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);

  useEffect(() => {
    projectService.getOne(id).then((r) => setProject(r.data.data));
  }, [id]);

  if (!project) return <LoadingScreen />;

  return (
    <Box>
      <PageHeader
        title={project.name}
        breadcrumbs={[{ label: 'Projects', to: '/projects' }, { label: project.name }]}
      />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Box display="flex" gap={1} mb={2}>
                <StatusChip status={project.status} />
                <StatusChip status={project.priority} />
              </Box>
              <Typography paragraph>{project.description}</Typography>
              <Typography variant="body2">Client: {project.clientName}</Typography>
              <Typography variant="body2">
                Deadline: {project.deadline ? dayjs(project.deadline).format('MMM D, YYYY') : '—'}
              </Typography>
              <Box mt={2}>
                <Typography variant="body2" gutterBottom>Progress: {project.progress}%</Typography>
                <LinearProgress variant="determinate" value={project.progress} sx={{ height: 10, borderRadius: 4 }} />
              </Box>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Tasks</Typography>
              <List>
                {project.tasks?.map((t) => (
                  <ListItemButton
                    key={t._id}
                    onClick={() => navigate(`/tasks/${t._id}`)}
                  >
                    <ListItemText
                      primary={t.name}
                      secondary={t.assignedTo?.name}
                    />
                    <StatusChip status={t.status} />
                  </ListItemButton>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Team</Typography>
              {project.teamMembers?.map((m) => (
                <Box key={m._id} display="flex" alignItems="center" gap={1} mb={1}>
                  <Avatar sx={{ width: 32, height: 32 }}>{m.name?.[0]}</Avatar>
                  <Box>
                    <Typography variant="body2">{m.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{m.department}</Typography>
                  </Box>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ProjectDetail;
