import { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, TextField, Button, Grid, Tabs, Tab, IconButton, List, ListItem, ListItemText,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';
import { settingsService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import LoadingScreen from '../../components/common/LoadingScreen';

const Settings = () => {
  const [tab, setTab] = useState(0);
  const [settings, setSettings] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [holidayForm, setHolidayForm] = useState({ name: '', date: '' });
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    const [s, h] = await Promise.all([
      settingsService.get(),
      settingsService.getHolidays(),
    ]);
    setSettings(s.data.data);
    setHolidays(h.data.data);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      const formData = new FormData();
      formData.append('companyName', settings.companyName);
      formData.append('lunchDuration', settings.lunchDuration);
      formData.append('timezone', settings.timezone);
      formData.append('lateThresholdMinutes', settings.lateThresholdMinutes);
      formData.append('autoLogoutMinutes', settings.autoLogoutMinutes);
      formData.append('loginUrl', settings.loginUrl);
      formData.append('workingHours', JSON.stringify(settings.workingHours));
      formData.append('smtp', JSON.stringify(settings.smtp));
      formData.append('passwordPolicy', JSON.stringify(settings.passwordPolicy));
      const { data } = await settingsService.update(formData);
      setSettings(data.data);
      enqueueSnackbar('Settings saved', { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed', { variant: 'error' });
    }
  };

  const addHoliday = async () => {
    await settingsService.createHoliday(holidayForm);
    setHolidayForm({ name: '', date: '' });
    load();
    enqueueSnackbar('Holiday added', { variant: 'success' });
  };

  const deleteHoliday = async (id) => {
    await settingsService.deleteHoliday(id);
    load();
  };

  if (!settings) return <LoadingScreen />;

  const update = (path, value) => {
    const keys = path.split('.');
    setSettings((prev) => {
      const next = { ...prev };
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) {
        obj[keys[i]] = { ...obj[keys[i]] };
        obj = obj[keys[i]];
      }
      obj[keys[keys.length - 1]] = value;
      return next;
    });
  };

  return (
    <Box>
      <PageHeader title="Settings" breadcrumbs={[{ label: 'Settings' }]} />

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Company" />
        <Tab label="Working Hours" />
        <Tab label="SMTP" />
        <Tab label="Password Policy" />
        <Tab label="Holidays" />
      </Tabs>

      {tab === 0 && (
        <Card>
          <CardContent>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Company Name" value={settings.companyName || ''}
                  onChange={(e) => update('companyName', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Timezone" value={settings.timezone || ''}
                  onChange={(e) => update('timezone', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Login URL" value={settings.loginUrl || ''}
                  onChange={(e) => update('loginUrl', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Auto Logout (minutes)" type="number"
                  value={settings.autoLogoutMinutes || 30}
                  onChange={(e) => update('autoLogoutMinutes', Number(e.target.value))} />
              </Grid>
            </Grid>
            <Button variant="contained" onClick={save} sx={{ mt: 2 }}>Save</Button>
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Card>
          <CardContent>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField fullWidth label="Start Time" type="time" InputLabelProps={{ shrink: true }}
                  value={settings.workingHours?.start || '09:00'}
                  onChange={(e) => update('workingHours.start', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField fullWidth label="End Time" type="time" InputLabelProps={{ shrink: true }}
                  value={settings.workingHours?.end || '18:00'}
                  onChange={(e) => update('workingHours.end', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField fullWidth label="Full Day Hours" type="number"
                  value={settings.workingHours?.fullDayHours || 8}
                  onChange={(e) => update('workingHours.fullDayHours', Number(e.target.value))} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField fullWidth label="Lunch Duration (min)" type="number"
                  value={settings.lunchDuration || 60}
                  onChange={(e) => update('lunchDuration', Number(e.target.value))} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField fullWidth label="Late Threshold (min)" type="number"
                  value={settings.lateThresholdMinutes || 15}
                  onChange={(e) => update('lateThresholdMinutes', Number(e.target.value))} />
              </Grid>
            </Grid>
            <Button variant="contained" onClick={save} sx={{ mt: 2 }}>Save</Button>
          </CardContent>
        </Card>
      )}

      {tab === 2 && (
        <Card>
          <CardContent>
            <Grid container spacing={2}>
              {['host', 'port', 'user', 'pass', 'fromEmail', 'fromName'].map((f) => (
                <Grid size={{ xs: 12, sm: 6 }} key={f}>
                  <TextField fullWidth label={f} type={f === 'pass' ? 'password' : 'text'}
                    value={settings.smtp?.[f] || ''}
                    onChange={(e) => update(`smtp.${f}`, e.target.value)} />
                </Grid>
              ))}
            </Grid>
            <Button variant="contained" onClick={save} sx={{ mt: 2 }}>Save</Button>
          </CardContent>
        </Card>
      )}

      {tab === 3 && (
        <Card>
          <CardContent>
            <TextField fullWidth label="Min Length" type="number" margin="normal"
              value={settings.passwordPolicy?.minLength || 8}
              onChange={(e) => update('passwordPolicy.minLength', Number(e.target.value))} />
            <Typography variant="body2" color="text.secondary" mt={1}>
              Password must contain uppercase, lowercase, number, and special character by default.
            </Typography>
            <Button variant="contained" onClick={save} sx={{ mt: 2 }}>Save</Button>
          </CardContent>
        </Card>
      )}

      {tab === 4 && (
        <Card>
          <CardContent>
            <Box display="flex" gap={2} mb={2}>
              <TextField label="Holiday Name" size="small" value={holidayForm.name}
                onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })} />
              <TextField label="Date" type="date" size="small" InputLabelProps={{ shrink: true }}
                value={holidayForm.date}
                onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })} />
              <Button variant="contained" onClick={addHoliday}>Add</Button>
            </Box>
            <List>
              {holidays.map((h) => (
                <ListItem key={h._id} secondaryAction={
                  <IconButton onClick={() => deleteHoliday(h._id)}><DeleteIcon /></IconButton>
                }>
                  <ListItemText primary={h.name} secondary={dayjs(h.date).format('MMM D, YYYY')} />
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default Settings;
