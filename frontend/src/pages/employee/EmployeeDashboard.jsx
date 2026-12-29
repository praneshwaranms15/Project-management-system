import { useEffect, useState } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, Button, ButtonGroup, List, ListItem, ListItemText, Chip,
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';
//import { dashboardService, attendanceService } from '../../services';
import StatCard from '../../components/common/StatCard';
import PageHeader from '../../components/common/PageHeader';
import LoadingScreen from '../../components/common/LoadingScreen';
import {
  dashboardService,
  attendanceService,
  settingsService,
} from '../../services';

const EmployeeDashboard = () => {
  const [data, setData] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [spark, setSpark] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    try {
      const [dashRes, attRes] = await Promise.all([
        dashboardService.getEmployee(),
        attendanceService.getToday(),
      ]);
      setData(dashRes.data.data);
      setAttendance(attRes.data.data);
      try {
        const sparkRes = await settingsService.getTodaySpark();
        setSpark(sparkRes.data.data || null);
      } catch (error) {
        console.error('Failed to load Spark:', error);
        setSpark(null);
      }
    } catch {
      enqueueSnackbar('Failed to load dashboard', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAttendance = async (action) => {
    setActionLoading(true);
    try {
      const fn = {
        checkIn: attendanceService.checkIn,
        lunchOut: attendanceService.lunchOut,
        lunchIn: attendanceService.lunchIn,
        checkOut: attendanceService.checkOut,
      }[action];
      const { data: res } = await fn();
      setAttendance(res.data);
      enqueueSnackbar(res.message, { variant: 'success' });
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Action failed', { variant: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingScreen />;

  const cards = data?.cards || {};

  return (
    <Box>
      <PageHeader title="My Dashboard" breadcrumbs={[{ label: 'Dashboard' }]} />
      <Card
  sx={{
    mb: 3,
    background: 'linear-gradient(120deg, #172b42, #203c59)',
    border: '1px solid #28516b',
  }}
>
  <CardContent>
    <Typography variant="h6" fontWeight="bold" gutterBottom>
      ✨ Spark of the Day
    </Typography>

    {spark ? (
      <>
        <Typography variant="h6" sx={{ mt: 2, lineHeight: 1.7 }}>
          "{spark.quote}"
        </Typography>

        {spark.author && (
          <Typography color="primary.light" mt={1} sx={{ fontStyle: { xs: 'italic', sm: 'normal' } }}>
            — {spark.author}
          </Typography>
        )}

        {spark.category && (
          <Chip
            label={spark.category}
            size="small"
            sx={{ mt: 1 }}
          />
        )}

        {spark.image && (
          <Box
            component="img"
            src={spark.image}
            alt="Spark of the Day"
            sx={{
              mt: 2,
              width: '100%',
              maxHeight: 180,
              objectFit: 'cover',
              borderRadius: 2,
            }}
          />
        )}
      </>
    ) : (
      <Typography color="text.secondary">
        No Spark of the Day available for today.
      </Typography>
    )}
  </CardContent>
</Card>
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Today's Attendance</Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            {dayjs().format('dddd, MMMM D, YYYY')}
            {attendance?.checkIn && ` · Checked in at ${dayjs(attendance.checkIn).format('h:mm A')}`}
          </Typography>
          <ButtonGroup variant="contained" disabled={actionLoading} sx={{ flexWrap: 'wrap', gap: 0 }}>
            <Button
              onClick={() => handleAttendance('checkIn')}
              disabled={!!attendance?.checkIn}
              color="success"
            >
              Check In
            </Button>
            <Button
              onClick={() => handleAttendance('lunchOut')}
              disabled={!attendance?.checkIn || !!attendance?.lunchOut}
              color="warning"
            >
              Lunch Out
            </Button>
            <Button
              onClick={() => handleAttendance('lunchIn')}
              disabled={!attendance?.lunchOut || !!attendance?.lunchIn}
              color="info"
            >
              Lunch In
            </Button>
            <Button
              onClick={() => handleAttendance('checkOut')}
              disabled={!attendance?.checkIn || (!!attendance?.lunchOut && !attendance?.lunchIn) || !!attendance?.checkOut}
              color="error"
            >
              Check Out
            </Button>
          </ButtonGroup>
          {attendance && (
            <Box display="flex" gap={2} mt={2} flexWrap="wrap">
              {attendance.checkIn && <Chip label={`In: ${dayjs(attendance.checkIn).format('h:mm A')}`} size="small" />}
              {attendance.lunchOut && <Chip label={`Lunch Out: ${dayjs(attendance.lunchOut).format('h:mm A')}`} size="small" />}
              {attendance.lunchIn && <Chip label={`Lunch In: ${dayjs(attendance.lunchIn).format('h:mm A')}`} size="small" />}
              {attendance.checkOut && <Chip label={`Out: ${dayjs(attendance.checkOut).format('h:mm A')}`} size="small" />}
              {attendance.totalWorkingHours > 0 && (
                <Chip label={`Hours: ${attendance.totalWorkingHours}h`} color="primary" size="small" />
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      <Grid container spacing={2.5} mb={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Today's Tasks" value={cards.todayTasks || 0} icon={<AssignmentIcon />} color="#1565c0" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Pending Tasks" value={cards.pendingTasks || 0} icon={<HourglassEmptyIcon />} color="#ed6c02" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Completed Tasks" value={cards.completedTasks || 0} icon={<CheckCircleIcon />} color="#2e7d32" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Working Hours Today" value={`${cards.workingHoursToday || 0}h`} icon={<AccessTimeIcon />} color="#7b1fa2" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard title="Leaves Remaining" value={cards.leavesRemaining || 0} icon={<EventBusyIcon />} color="#0288d1" />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Upcoming Deadlines</Typography>
              <List dense>
                {data?.upcomingDeadlines?.map((t) => (
                  <ListItem key={t._id} disableGutters>
                    <ListItemText
                      primary={t.name}
                      secondary={`Due: ${dayjs(t.endDate).format('MMM D, YYYY')}`}
                    />
                    <Chip label={t.priority} size="small" />
                  </ListItem>
                ))}
                {!data?.upcomingDeadlines?.length && (
                  <Typography variant="body2" color="text.secondary">No upcoming deadlines</Typography>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Recent Notifications</Typography>
              <List dense>
                {data?.recentNotifications?.map((n) => (
                  <ListItem key={n._id} disableGutters>
                    <ListItemText
                      primary={n.title}
                      secondary={n.message}
                      primaryTypographyProps={{ fontWeight: n.isRead ? 400 : 600 }}
                    />
                  </ListItem>
                ))}
                {!data?.recentNotifications?.length && (
                  <Typography variant="body2" color="text.secondary">No notifications</Typography>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default EmployeeDashboard;
