import { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, Chip,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import { extraService } from '../../services';
import PageHeader from '../../components/common/PageHeader';

const Announcements = () => {
  const { user } = useSelector((s) => s.auth);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset } = useForm();
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    const { data } = await extraService.getAnnouncements();
    setItems(data.data);
  };

  useEffect(() => { load(); }, []);

  const onCreate = async (data) => {
    await extraService.createAnnouncement(data);
    enqueueSnackbar('Announcement posted', { variant: 'success' });
    setOpen(false);
    reset();
    load();
  };

  return (
    <Box>
      <PageHeader
        title="Announcements"
        breadcrumbs={[{ label: 'Announcements' }]}
        action={
          user?.role === 'admin' && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
              New Announcement
            </Button>
          )
        }
      />

      {items.map((a) => (
        <Card key={a._id} sx={{ mb: 2 }}>
          <CardContent>
            <Box display="flex" justifyContent="space-between" mb={1}>
              <Typography variant="h6">{a.title}</Typography>
              <Chip label={a.priority} size="small" color={a.priority === 'high' ? 'error' : 'default'} />
            </Box>
            <Typography paragraph>{a.content}</Typography>
            <Typography variant="caption" color="text.secondary">
              By {a.createdBy?.name} · {dayjs(a.createdAt).format('MMM D, YYYY')}
            </Typography>
          </CardContent>
        </Card>
      ))}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onCreate)}>
          <DialogTitle>New Announcement</DialogTitle>
          <DialogContent>
            <TextField fullWidth label="Title" margin="normal" {...register('title', { required: true })} />
            <TextField fullWidth label="Content" margin="normal" multiline rows={4} {...register('content', { required: true })} />
            <TextField fullWidth select label="Priority" margin="normal" defaultValue="medium" {...register('priority')}>
              {['low', 'medium', 'high'].map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
            </TextField>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Post</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Announcements;
