import { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, TextField, Button, IconButton, Grid, Switch, FormControlLabel,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { useSnackbar } from 'notistack';
import { extraService } from '../../services';
import PageHeader from '../../components/common/PageHeader';

const COLORS = ['#fff59d', '#ffcc80', '#ef9a9a', '#ce93d8', '#90caf9', '#a5d6a7'];

const Notes = () => {
  const [notes, setNotes] = useState([]);
  const [form, setForm] = useState({ title: '', content: '', isSticky: false, color: COLORS[0] });
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    const { data } = await extraService.getNotes();
    setNotes(data.data);
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    if (!form.title) return;
    await extraService.createNote(form);
    setForm({ title: '', content: '', isSticky: false, color: COLORS[0] });
    load();
    enqueueSnackbar('Note created', { variant: 'success' });
  };

  const remove = async (id) => {
    await extraService.deleteNote(id);
    load();
  };

  return (
    <Box>
      <PageHeader title="Notes & Sticky Notes" breadcrumbs={[{ label: 'Notes' }]} />

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth label="Title" size="small" value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth label="Content" size="small" value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }} display="flex" alignItems="center" gap={1}>
              <FormControlLabel
                control={<Switch checked={form.isSticky} onChange={(e) => setForm({ ...form, isSticky: e.target.checked })} />}
                label="Sticky"
              />
              <Button variant="contained" startIcon={<AddIcon />} onClick={create}>Add</Button>
            </Grid>
          </Grid>
          <Box display="flex" gap={1} mt={1}>
            {COLORS.map((c) => (
              <Box key={c} onClick={() => setForm({ ...form, color: c })}
                sx={{
                  width: 24, height: 24, borderRadius: '50%', bgcolor: c, cursor: 'pointer',
                  border: form.color === c ? '2px solid #1565c0' : '2px solid transparent',
                }} />
            ))}
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        {notes.map((n) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={n._id}>
            <Card sx={{ bgcolor: n.color, color: '#333', minHeight: 140 }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between">
                  <Typography fontWeight={700}>{n.title}</Typography>
                  <IconButton size="small" onClick={() => remove(n._id)}><DeleteIcon fontSize="small" /></IconButton>
                </Box>
                <Typography variant="body2" mt={1}>{n.content}</Typography>
                {n.isSticky && (
                  <Typography variant="caption" sx={{ opacity: 0.7 }}>📌 Sticky</Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default Notes;
