import { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, Grid, Avatar, List, ListItem, ListItemAvatar, ListItemText,
} from '@mui/material';
import { useSelector } from 'react-redux';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { employeeService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import LoadingScreen from '../../components/common/LoadingScreen';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const Performance = () => {
  const { user } = useSelector((s) => s.auth);
  const isAdmin = user?.role === 'admin';
  const [perf, setPerf] = useState(null);
  const [rankings, setRankings] = useState([]);

  useEffect(() => {
    employeeService.getPerformance().then((r) => setPerf(r.data.data));
    if (isAdmin) employeeService.getRankings().then((r) => setRankings(r.data.data));
  }, [isAdmin]);

  if (!perf) return <LoadingScreen />;

  const barData = {
    labels: ['Assigned', 'Completed', 'Late Count'],
    datasets: [{
      label: 'Metrics',
      data: [perf.tasksAssigned, perf.tasksCompleted, perf.lateCount],
      backgroundColor: ['#1565c0', '#2e7d32', '#ed6c02'],
      borderRadius: 6,
    }],
  };

  const scoreData = {
    labels: ['Score', 'Remaining'],
    datasets: [{
      data: [perf.performanceScore, Math.max(0, 100 - perf.performanceScore)],
      backgroundColor: ['#7b1fa2', '#e0e0e0'],
    }],
  };

  return (
    <Box>
      <PageHeader title="Performance" breadcrumbs={[{ label: 'Performance' }]} />

      <Grid container spacing={2.5} mb={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Tasks Assigned" value={perf.tasksAssigned} icon={<AssignmentIcon />} color="#1565c0" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Tasks Completed" value={perf.tasksCompleted} icon={<CheckCircleIcon />} color="#2e7d32" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Attendance %" value={`${perf.attendancePercent}%`} icon={<AccessTimeIcon />} color="#0288d1" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Performance Score" value={perf.performanceScore} icon={<TrendingUpIcon />} color="#7b1fa2" />
        </Grid>
      </Grid>

      <Grid container spacing={2.5} mb={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Metrics</Typography>
              <Box height={250}>
                <Bar data={barData} options={{ responsive: true, maintainAspectRatio: false }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Performance Score</Typography>
              <Box height={250} display="flex" alignItems="center" justifyContent="center">
                <Doughnut data={scoreData} options={{ responsive: true, maintainAspectRatio: false }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Details</Typography>
              <Typography>Avg Completion Time: {perf.averageCompletionTime}h</Typography>
              <Typography>Working Hours: {perf.workingHours}h</Typography>
              <Typography>Late Count: {perf.lateCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        {isAdmin && (
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Employee Rankings</Typography>
                <List dense>
                  {rankings.map((r, i) => (
                    <ListItem key={r._id}>
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: i < 3 ? 'primary.main' : 'grey.400' }}>
                          {i + 1}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={r.name}
                        secondary={`${r.department} · Score: ${r.performanceScore}`}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default Performance;
