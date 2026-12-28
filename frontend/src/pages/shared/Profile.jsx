import { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, Grid, TextField, Button, Avatar, Tabs, Tab, List, ListItem, ListItemText,
} from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { useSnackbar } from 'notistack';
import { employeeService } from '../../services';
import { getLoginHistory } from '../../services/authService';
import { updateUser } from '../../redux/slices/authSlice';
import PageHeader from '../../components/common/PageHeader';
import dayjs from 'dayjs';

const Profile = () => {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const [tab, setTab] = useState(0);
  const [form, setForm] = useState({});
  const [documents, setDocuments] = useState([]);
  const [history, setHistory] = useState({ loginHistory: [], sessions: [] });
  const [profileImage, setProfileImage] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        dateOfBirth: user.dateOfBirth ? dayjs(user.dateOfBirth).format('YYYY-MM-DD') : '',
        street: user.address?.street || '',
        city: user.address?.city || '',
        state: user.address?.state || '',
        zip: user.address?.zip || '',
        country: user.address?.country || '',
        emergencyName: user.emergencyContact?.name || '',
        emergencyPhone: user.emergencyContact?.phone || '',
        emergencyRelation: user.emergencyContact?.relation || '',
      });
    }
  }, [user]);

  useEffect(() => {
    employeeService.getDocuments().then((r) => setDocuments(r.data.data));
    getLoginHistory().then((r) => setHistory(r.data.data));
  }, []);

  const saveProfile = async () => {
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('phone', form.phone);
      if (form.dateOfBirth) formData.append('dateOfBirth', form.dateOfBirth);
      formData.append('address', JSON.stringify({
        street: form.street, city: form.city, state: form.state, zip: form.zip, country: form.country,
      }));
      formData.append('emergencyContact', JSON.stringify({
        name: form.emergencyName, phone: form.emergencyPhone, relation: form.emergencyRelation,
      }));
      if (profileImage) formData.append('profileImage', profileImage);
      const { data } = await employeeService.updateProfile(formData);
      dispatch(updateUser(data.data));
      enqueueSnackbar('Profile updated', { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed', { variant: 'error' });
    }
  };

  const uploadDoc = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('document', file);
    formData.append('type', type);
    formData.append('title', file.name);
    await employeeService.uploadDocument(formData);
    const { data } = await employeeService.getDocuments();
    setDocuments(data.data);
    enqueueSnackbar('Document uploaded', { variant: 'success' });
  };

  return (
    <Box>
      <PageHeader title="My Profile" breadcrumbs={[{ label: 'Profile' }]} />

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" alignItems="center" gap={3}>
            <Avatar
              src={user?.profileImage}
              sx={{ width: 80, height: 80, fontSize: 32, bgcolor: 'primary.main' }}
            >
              {user?.name?.[0]}
            </Avatar>
            <Box>
              <Typography variant="h5">{user?.name}</Typography>
              <Typography color="text.secondary">{user?.designation} · {user?.department}</Typography>
              <Typography variant="body2">{user?.email} · ID: {user?.employeeId}</Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Personal Details" />
        <Tab label="Documents" />
        <Tab label="Login History" />
      </Tabs>

      {tab === 0 && (
        <Card>
          <CardContent>
            <Grid container spacing={2}>
              {['name', 'phone', 'dateOfBirth', 'street', 'city', 'state', 'zip', 'country',
                'emergencyName', 'emergencyPhone', 'emergencyRelation'].map((field) => (
                <Grid size={{ xs: 12, sm: 6 }} key={field}>
                  <TextField
                    fullWidth
                    label={field.replace(/([A-Z])/g, ' $1')}
                    type={field === 'dateOfBirth' ? 'date' : 'text'}
                    InputLabelProps={field === 'dateOfBirth' ? { shrink: true } : undefined}
                    value={form[field] || ''}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  />
                </Grid>
              ))}
              <Grid size={{ xs: 12 }}>
                <Button variant="outlined" component="label" sx={{ mr: 2 }}>
                  Change Photo
                  <input type="file" hidden accept="image/*" onChange={(e) => setProfileImage(e.target.files[0])} />
                </Button>
                <Button variant="contained" onClick={saveProfile}>Save Profile</Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Card>
          <CardContent>
            <Box display="flex" gap={1} mb={2} flexWrap="wrap">
              {['pan', 'aadhar', 'resume', 'certificate'].map((type) => (
                <Button key={type} variant="outlined" component="label" size="small">
                  Upload {type.toUpperCase()}
                  <input type="file" hidden onChange={(e) => uploadDoc(e, type)} />
                </Button>
              ))}
            </Box>
            <List>
              {documents.map((d) => (
                <ListItem key={d._id}>
                  <ListItemText
                    primary={d.title}
                    secondary={`${d.type.toUpperCase()} · ${dayjs(d.createdAt).format('MMM D, YYYY')}`}
                  />
                  <Button size="small" href={d.path} target="_blank">View</Button>
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      {tab === 2 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Login History</Typography>
            <List dense>
              {history.loginHistory?.slice(0, 20).map((h, i) => (
                <ListItem key={i}>
                  <ListItemText
                    primary={`${h.success ? 'Success' : 'Failed'} · ${h.device || 'Unknown'} · ${h.ipAddress || ''}`}
                    secondary={dayjs(h.loginAt).format('MMM D, YYYY h:mm A')}
                  />
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default Profile;
