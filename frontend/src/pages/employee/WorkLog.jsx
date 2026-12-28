import { useEffect, useState } from 'react';
import { Box, Card, CardContent, TextField, Button, Typography, List, ListItem, ListItemText } from '@mui/material';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';
import { extraService } from '../../services';
import PageHeader from '../../components/common/PageHeader';

const WorkLog = () => {
  const [content, setContent] = useState('');
  const [logs, setLogs] = useState([]);
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    const { data } = await extraService.getWorkLogs();
    setLogs(data.data);
    const today = data.data.find((l) => dayjs(l.date).isSame(dayjs(), 'day'));
    if (today) setContent(today.content);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    await extraService.createWorkLog({ content });
    enqueueSnackbar('Work log saved', { variant: 'success' });
    load();
  };

  return (
    <Box>
      <PageHeader title="Daily Work Log" breadcrumbs={[{ label: 'Work Log' }]} />
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Today's Log — {dayjs().format('MMMM D, YYYY')}
          </Typography>
          <TextField
            fullWidth multiline rows={6}
            placeholder="What did you work on today?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <Button variant="contained" onClick={save} sx={{ mt: 2 }}>Save Work Log</Button>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>Previous Logs</Typography>
          <List>
            {logs.map((l) => (
              <ListItem key={l._id} alignItems="flex-start" divider>
                <ListItemText
                  primary={dayjs(l.date).format('MMM D, YYYY')}
                  secondary={l.content}
                />
              </ListItem>
            ))}
          </List>
        </CardContent>
      </Card>
    </Box>
  );
};

export default WorkLog;
