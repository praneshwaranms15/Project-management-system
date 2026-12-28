import { useEffect, useState } from 'react';
import { Grid, Card, CardContent, Typography, Box, List, ListItem, ListItemText, Avatar, Chip } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FolderIcon from '@mui/icons-material/Folder';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import { dashboardService } from '../../services';
import StatCard from '../../components/common/StatCard';
import PageHeader from '../../components/common/PageHeader';
import LoadingScreen from '../../components/common/LoadingScreen';
import dayjs from 'dayjs';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService.getAdmin().then((res) => {
      setData(res.data.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <LoadingScreen />;
  if (!data) return null;

  const { cards, graphs, recentActivities, latestLogins, pendingTasks, upcomingDeadlines } = data;

  const attendanceChart = {
    labels: graphs.attendanceTrend.map((d) => dayjs(d.date).format('MMM D')),
    datasets: [{
      label: 'Present',
      data: graphs.attendanceTrend.map((d) => d.present),
      borderColor: '#1565c0',
      backgroundColor: 'rgba(21,101,192,0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  const taskChart = {
    labels: graphs.taskCompletion.map((t) => t._id.replace(/_/g, ' ')),
    datasets: [{
      data: graphs.taskCompletion.map((t) => t.count),
      backgroundColor: ['#ff9800', '#2196f3', '#9c27b0', '#4caf50', '#f44336'],
    }],
  };

  const performanceChart = {
    labels: graphs.employeePerformance.map((e) => e.name.split(' ')[0]),
    datasets: [{
      label: 'Score',
      data: graphs.employeePerformance.map((e) => e.performanceScore),
      backgroundColor: '#7b1fa2',
      borderRadius: 6,
    }],
  };

  return (
    <Box>
      <PageHeader title="Admin Dashboard" breadcrumbs={[{ label: 'Dashboard' }]} />

      <Grid container spacing={2.5} mb={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Present Today" value={cards.employeesPresent} icon={<PeopleIcon />} color="#2e7d32" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Absent Today" value={cards.employeesAbsent} icon={<PersonOffIcon />} color="#d32f2f" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Late Employees" value={cards.lateEmployees} icon={<WarningAmberIcon />} color="#ed6c02" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Leave Requests" value={cards.leaveRequests} icon={<EventBusyIcon />} color="#9c27b0" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Tasks Pending" value={cards.tasksPending} icon={<AssignmentIcon />} color="#1565c0" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Tasks Completed" value={cards.tasksCompleted} icon={<CheckCircleIcon />} color="#2e7d32" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Active Projects" value={cards.projectsActive} icon={<FolderIcon />} color="#0288d1" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Today's Attendance" value={cards.todayAttendance} icon={<AccessTimeIcon />} color="#7b1fa2" />
        </Grid>
      </Grid>

      <Grid container spacing={2.5} mb={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Attendance Trend</Typography>
              <Box height={280}>
                <Line data={attendanceChart} options={{ responsive: true, maintainAspectRatio: false }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Task Completion</Typography>
              <Box height={280} display="flex" alignItems="center" justifyContent="center">
                <Doughnut data={taskChart} options={{ responsive: true, maintainAspectRatio: false }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Employee Performance</Typography>
              <Box height={250}>
                <Bar data={performanceChart} options={{ responsive: true, maintainAspectRatio: false }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Project Progress</Typography>
              {graphs.projectProgress.map((p) => (
                <Box key={p._id} mb={1.5}>
                  <Box display="flex" justifyContent="space-between" mb={0.5}>
                    <Typography variant="body2">{p.name}</Typography>
                    <Typography variant="body2" fontWeight={600}>{p.progress}%</Typography>
                  </Box>
                  <Box sx={{ height: 8, bgcolor: 'action.hover', borderRadius: 4 }}>
                    <Box sx={{ height: 8, width: `${p.progress}%`, bgcolor: 'primary.main', borderRadius: 4 }} />
                  </Box>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Recent Activities</Typography>
              <List dense>
                {recentActivities?.slice(0, 8).map((a) => (
                  <ListItem key={a._id} disableGutters>
                    <Avatar sx={{ width: 32, height: 32, mr: 1.5, fontSize: 14 }}>
                      {a.user?.name?.[0]}
                    </Avatar>
                    <ListItemText
                      primary={a.description}
                      secondary={dayjs(a.createdAt).format('MMM D, h:mm A')}
                      primaryTypographyProps={{ variant: 'body2' }}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Pending Tasks</Typography>
              <List dense>
                {pendingTasks?.slice(0, 8).map((t) => (
                  <ListItem key={t._id} disableGutters>
                    <ListItemText
                      primary={t.name}
                      secondary={t.assignedTo?.name}
                      primaryTypographyProps={{ variant: 'body2' }}
                    />
                    <Chip label={t.priority} size="small" color={t.priority === 'high' || t.priority === 'critical' ? 'error' : 'default'} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Upcoming Deadlines</Typography>
              <List dense>
                {upcomingDeadlines?.slice(0, 8).map((t) => (
                  <ListItem key={t._id} disableGutters>
                    <ListItemText
                      primary={t.name}
                      secondary={`Due: ${dayjs(t.endDate).format('MMM D, YYYY')}`}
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

export default AdminDashboard;
