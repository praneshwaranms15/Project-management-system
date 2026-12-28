import { useEffect, useState } from 'react';
import {
  Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Card, CardContent, Typography, Grid, Chip,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import { extraService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import LoadingScreen from '../../components/common/LoadingScreen';

const Meetings = () => {
  const [meetings, setMeetings] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { register, handleSubmit, reset } = useForm();
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    const { data } = await extraService.getMeetings();
    setMeetings(data.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const onCreate = async (data) => {
    try {
      await extraService.createMeeting(data);
      enqueueSnackbar('Meeting scheduled', { variant: 'success' });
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
        title="Meeting Scheduler"
        breadcrumbs={[{ label: 'Meetings' }]}
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
            Schedule Meeting
          </Button>
        }
      />

      <Grid container spacing={2}>
        {meetings.map((m) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={m._id}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="h6">{m.title}</Typography>
                  <Chip label={m.status} size="small" color={m.status === 'scheduled' ? 'primary' : 'default'} />
                </Box>
                <Typography variant="body2" color="text.secondary" gutterBottom>{m.description}</Typography>
                <Typography variant="body2">
                  {dayjs(m.startTime).format('MMM D, h:mm A')} — {dayjs(m.endTime).format('h:mm A')}
                </Typography>
                {m.location && <Typography variant="body2">📍 {m.location}</Typography>}
                {m.meetingLink && (
                  <Typography variant="body2" component="a" href={m.meetingLink} target="_blank" color="primary">
                    Join Meeting
                  </Typography>
                )}
                <Typography variant="caption" display="block" mt={1}>
                  By {m.createdBy?.name} · {m.participants?.length || 0} participants
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onCreate)}>
          <DialogTitle>Schedule Meeting</DialogTitle>
          <DialogContent>
            <TextField fullWidth label="Title" margin="normal" {...register('title', { required: true })} />
            <TextField fullWidth label="Description" margin="normal" multiline rows={2} {...register('description')} />
            <TextField fullWidth label="Start Time" type="datetime-local" margin="normal"
              InputLabelProps={{ shrink: true }} {...register('startTime', { required: true })} />
            <TextField fullWidth label="End Time" type="datetime-local" margin="normal"
              InputLabelProps={{ shrink: true }} {...register('endTime', { required: true })} />
            <TextField fullWidth label="Location" margin="normal" {...register('location')} />
            <TextField fullWidth label="Meeting Link" margin="normal" {...register('meetingLink')} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Schedule</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Meetings;
