
import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Tabs,
  Tab,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';

import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CloseIcon from '@mui/icons-material/Close';
import ImageIcon from '@mui/icons-material/Image';

import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';

import { settingsService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import LoadingScreen from '../../components/common/LoadingScreen';

const Settings = () => {
  const [tab, setTab] = useState(0);

  const [settings, setSettings] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [sparks, setSparks] = useState([]);

  const [holidayForm, setHolidayForm] = useState({
    name: '',
    date: '',
  });

  const [sparkForm, setSparkForm] = useState({
    date: dayjs().format('YYYY-MM-DD'),
    quote: '',
    author: '',
    category: '',
  });

  const [sparkImage, setSparkImage] = useState(null);
  const [sparkImagePreview, setSparkImagePreview] = useState('');
  const [editingSparkId, setEditingSparkId] = useState(null);
  const [savingSpark, setSavingSpark] = useState(false);

  const { enqueueSnackbar } = useSnackbar();

  // API image URL
  const API_BASE = import.meta.env.VITE_API_URL || '/api';

  const getImageUrl = (image) => {
    if (!image) return '';

    if (image.startsWith('http')) return image;

    const serverUrl = API_BASE.replace(/\/api\/?$/, '');

    return `${serverUrl}${image}`;
  };

  // Create and clean up local image preview URL
  useEffect(() => {
    if (!sparkImage) {
      setSparkImagePreview('');
      return;
    }

    const previewUrl = URL.createObjectURL(sparkImage);
    setSparkImagePreview(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [sparkImage]);

  // Load all settings
  const load = async () => {
    try {
      const [s, h, sp] = await Promise.all([
        settingsService.get(),
        settingsService.getHolidays(),
        settingsService.getSparks(),
      ]);

      setSettings(s.data.data);
      setHolidays(h.data.data || []);
      setSparks(sp.data.data || []);
    } catch (err) {
      enqueueSnackbar(
        err.response?.data?.message || 'Failed to load settings',
        { variant: 'error' }
      );
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Update nested settings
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

  // Save company settings
  const save = async () => {
    try {
      const formData = new FormData();

      formData.append('companyName', settings.companyName || '');
      formData.append('lunchDuration', settings.lunchDuration ?? 60);
      formData.append('timezone', settings.timezone || '');

      formData.append(
        'lateThresholdMinutes',
        settings.lateThresholdMinutes ?? 15
      );

      formData.append(
        'autoLogoutMinutes',
        settings.autoLogoutMinutes ?? 30
      );

      formData.append('loginUrl', settings.loginUrl || '');

      formData.append(
        'workingHours',
        JSON.stringify(settings.workingHours || {})
      );

      formData.append('smtp', JSON.stringify(settings.smtp || {}));

      formData.append(
        'passwordPolicy',
        JSON.stringify(settings.passwordPolicy || {})
      );

      const { data } = await settingsService.update(formData);

      setSettings(data.data);

      enqueueSnackbar('Settings saved successfully', {
        variant: 'success',
      });
    } catch (err) {
      enqueueSnackbar(
        err.response?.data?.message || 'Failed to save settings',
        { variant: 'error' }
      );
    }
  };

  // Add Holiday
  const addHoliday = async () => {
    try {
      if (!holidayForm.name.trim() || !holidayForm.date) {
        enqueueSnackbar('Enter holiday name and date', {
          variant: 'warning',
        });
        return;
      }

      await settingsService.createHoliday(holidayForm);

      setHolidayForm({ name: '', date: '' });

      await load();

      enqueueSnackbar('Holiday added successfully', {
        variant: 'success',
      });
    } catch (err) {
      enqueueSnackbar(
        err.response?.data?.message || 'Failed to add holiday',
        { variant: 'error' }
      );
    }
  };

  // Delete Holiday
  const deleteHoliday = async (id) => {
    try {
      await settingsService.deleteHoliday(id);
      await load();

      enqueueSnackbar('Holiday deleted', {
        variant: 'success',
      });
    } catch (err) {
      enqueueSnackbar(
        err.response?.data?.message || 'Failed to delete holiday',
        { variant: 'error' }
      );
    }
  };

  // Reset Spark Form
  const resetSparkForm = () => {
    setSparkForm({
      date: dayjs().format('YYYY-MM-DD'),
      quote: '',
      author: '',
      category: '',
    });

    setSparkImage(null);
    setEditingSparkId(null);
  };

  // Handle Spark Image
  const handleSparkImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {
      enqueueSnackbar(
        'Please select a JPG, JPEG, PNG, GIF or WEBP image.',
        { variant: 'error' }
      );

      event.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      enqueueSnackbar('Image size must be 10 MB or less.', {
        variant: 'error',
      });

      event.target.value = '';
      return;
    }

    setSparkImage(file);
  };

  // Add or Update Spark
  const saveSpark = async () => {
    try {
      if (!sparkForm.date || !sparkForm.quote.trim()) {
        enqueueSnackbar('Date and quote are required', {
          variant: 'warning',
        });
        return;
      }

      setSavingSpark(true);

      const formData = new FormData();

      formData.append('date', sparkForm.date);
      formData.append('quote', sparkForm.quote.trim());
      formData.append('author', sparkForm.author.trim());
      formData.append('category', sparkForm.category.trim());

      if (sparkImage) {
        formData.append('image', sparkImage);
      }

      if (editingSparkId) {
        await settingsService.updateSpark(editingSparkId, formData);

        enqueueSnackbar('Spark updated successfully', {
          variant: 'success',
        });
      } else {
        await settingsService.createSpark(formData);

        enqueueSnackbar('Spark added successfully', {
          variant: 'success',
        });
      }

      resetSparkForm();
      await load();
    } catch (err) {
      enqueueSnackbar(
        err.response?.data?.message || 'Failed to save Spark',
        { variant: 'error' }
      );
    } finally {
      setSavingSpark(false);
    }
  };

  // Edit Spark
  const editSpark = (spark) => {
    setEditingSparkId(spark._id);

    setSparkForm({
      date: spark.date,
      quote: spark.quote || '',
      author: spark.author || '',
      category: spark.category || '',
    });

    setSparkImage(null);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  // Delete Spark
  const deleteSpark = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this Spark?'
    );

    if (!confirmed) return;

    try {
      await settingsService.deleteSpark(id);

      if (editingSparkId === id) {
        resetSparkForm();
      }

      await load();

      enqueueSnackbar('Spark deleted successfully', {
        variant: 'success',
      });
    } catch (err) {
      enqueueSnackbar(
        err.response?.data?.message || 'Failed to delete Spark',
        { variant: 'error' }
      );
    }
  };

  if (!settings) {
    return <LoadingScreen />;
  }

  return (
    <Box>
      <PageHeader
        title="Settings"
        breadcrumbs={[{ label: 'Settings' }]}
      />

      {/* SETTINGS TABS */}
      <Tabs
        value={tab}
        onChange={(_, value) => setTab(value)}
        sx={{ mb: 2 }}
        variant="scrollable"
        scrollButtons="auto"
      >
        <Tab label="Company" />
        <Tab label="Working Hours" />
        <Tab label="SMTP" />
        <Tab label="Password Policy" />
        <Tab label="Holidays" />
        <Tab label="Spark of the Day" />
      </Tabs>

      {/* COMPANY */}
      {tab === 0 && (
        <Card>
          <CardContent>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Company Name"
                  value={settings.companyName || ''}
                  onChange={(e) =>
                    update('companyName', e.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Timezone"
                  value={settings.timezone || ''}
                  onChange={(e) =>
                    update('timezone', e.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Login URL"
                  value={settings.loginUrl || ''}
                  onChange={(e) =>
                    update('loginUrl', e.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Auto Logout (minutes)"
                  type="number"
                  value={settings.autoLogoutMinutes ?? 30}
                  onChange={(e) =>
                    update(
                      'autoLogoutMinutes',
                      Number(e.target.value)
                    )
                  }
                />
              </Grid>
            </Grid>

            <Button
              variant="contained"
              onClick={save}
              sx={{ mt: 2 }}
            >
              Save
            </Button>
          </CardContent>
        </Card>
      )}

      {/* WORKING HOURS */}
      {tab === 1 && (
        <Card>
          <CardContent>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  label="Start Time"
                  type="time"
                  InputLabelProps={{ shrink: true }}
                  value={settings.workingHours?.start || '09:00'}
                  onChange={(e) =>
                    update('workingHours.start', e.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  label="End Time"
                  type="time"
                  InputLabelProps={{ shrink: true }}
                  value={settings.workingHours?.end || '18:00'}
                  onChange={(e) =>
                    update('workingHours.end', e.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  label="Full Day Hours"
                  type="number"
                  value={settings.workingHours?.fullDayHours ?? 8}
                  onChange={(e) =>
                    update(
                      'workingHours.fullDayHours',
                      Number(e.target.value)
                    )
                  }
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  label="Lunch Duration (min)"
                  type="number"
                  value={settings.lunchDuration ?? 60}
                  onChange={(e) =>
                    update('lunchDuration', Number(e.target.value))
                  }
                />
              </Grid>

              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  fullWidth
                  label="Late Threshold (min)"
                  type="number"
                  value={settings.lateThresholdMinutes ?? 15}
                  onChange={(e) =>
                    update(
                      'lateThresholdMinutes',
                      Number(e.target.value)
                    )
                  }
                />
              </Grid>
            </Grid>

            <Button
              variant="contained"
              onClick={save}
              sx={{ mt: 2 }}
            >
              Save
            </Button>
          </CardContent>
        </Card>
      )}

      {/* SMTP */}
      {tab === 2 && (
        <Card>
          <CardContent>
            <Grid container spacing={2}>
              {[
                'host',
                'port',
                'user',
                'pass',
                'fromEmail',
                'fromName',
              ].map((field) => (
                <Grid size={{ xs: 12, sm: 6 }} key={field}>
                  <TextField
                    fullWidth
                    label={field}
                    type={field === 'pass' ? 'password' : 'text'}
                    value={settings.smtp?.[field] || ''}
                    onChange={(e) =>
                      update(`smtp.${field}`, e.target.value)
                    }
                  />
                </Grid>
              ))}
            </Grid>

            <Button
              variant="contained"
              onClick={save}
              sx={{ mt: 2 }}
            >
              Save
            </Button>
          </CardContent>
        </Card>
      )}

      {/* PASSWORD POLICY */}
      {tab === 3 && (
        <Card>
          <CardContent>
            <TextField
              fullWidth
              label="Min Length"
              type="number"
              margin="normal"
              value={settings.passwordPolicy?.minLength ?? 8}
              onChange={(e) =>
                update(
                  'passwordPolicy.minLength',
                  Number(e.target.value)
                )
              }
            />

            <Typography
              variant="body2"
              color="text.secondary"
              mt={1}
            >
              Password must contain uppercase, lowercase,
              number, and special character by default.
            </Typography>

            <Button
              variant="contained"
              onClick={save}
              sx={{ mt: 2 }}
            >
              Save
            </Button>
          </CardContent>
        </Card>
      )}

      {/* HOLIDAYS */}
      {tab === 4 && (
        <Card>
          <CardContent>
            <Box
              display="flex"
              gap={2}
              mb={2}
              flexWrap="wrap"
            >
              <TextField
                label="Holiday Name"
                size="small"
                value={holidayForm.name}
                onChange={(e) =>
                  setHolidayForm({
                    ...holidayForm,
                    name: e.target.value,
                  })
                }
              />

              <TextField
                label="Date"
                type="date"
                size="small"
                InputLabelProps={{ shrink: true }}
                value={holidayForm.date}
                onChange={(e) =>
                  setHolidayForm({
                    ...holidayForm,
                    date: e.target.value,
                  })
                }
              />

              <Button variant="contained" onClick={addHoliday}>
                Add
              </Button>
            </Box>

            <List>
              {holidays.map((holiday) => (
                <ListItem
                  key={holiday._id}
                  secondaryAction={
                    <IconButton
                      onClick={() => deleteHoliday(holiday._id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  }
                >
                  <ListItemText
                    primary={holiday.name}
                    secondary={dayjs(holiday.date).format('MMM D, YYYY')}
                  />
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      {/* SPARK OF THE DAY */}
      {tab === 5 && (
        <Box>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={600} mb={2}>
                {editingSparkId ? 'Edit Spark' : 'Add Spark of the Day'}
              </Typography>

              <Grid container spacing={2}>
                {/* DATE */}
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    label="Select Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    value={sparkForm.date}
                    onChange={(e) =>
                      setSparkForm({
                        ...sparkForm,
                        date: e.target.value,
                      })
                    }
                  />
                </Grid>

                {/* CATEGORY */}
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    label="Category / Type (Optional)"
                    placeholder="Motivation, Success, Teamwork..."
                    value={sparkForm.category}
                    onChange={(e) =>
                      setSparkForm({
                        ...sparkForm,
                        category: e.target.value,
                      })
                    }
                  />
                </Grid>

                {/* AUTHOR */}
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    label="Author (Optional)"
                    placeholder="Author name"
                    value={sparkForm.author}
                    onChange={(e) =>
                      setSparkForm({
                        ...sparkForm,
                        author: e.target.value,
                      })
                    }
                  />
                </Grid>

                {/* QUOTE */}
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={4}
                    maxRows={12}
                    label="Quote"
                    placeholder="Enter your quote here... தமிழ், English, emojis ❤️🔥✨"
                    value={sparkForm.quote}
                    onChange={(e) =>
                      setSparkForm({
                        ...sparkForm,
                        quote: e.target.value,
                      })
                    }
                    helperText="Supports Tamil, English, Tanglish, emojis, special characters and multiple lines."
                  />
                </Grid>

                {/* IMAGE UPLOAD */}
                <Grid size={{ xs: 12, sm: 8 }}>
                  <Button
                    component="label"
                    variant="outlined"
                    fullWidth
                    startIcon={<ImageIcon />}
                    sx={{ height: 56 }}
                  >
                    Upload Image (Optional)

                    <input
                      hidden
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      onChange={handleSparkImageChange}
                    />
                  </Button>

                  <Typography
                    variant="caption"
                    display="block"
                    color="text.secondary"
                    mt={1}
                  >
                    Supported: JPG, JPEG, PNG, GIF, WEBP | Maximum 10 MB
                  </Typography>

                  {/* IMAGE PREVIEW */}
                  {sparkImagePreview && (
                    <Box mt={2}>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        mb={1}
                      >
                        Image Preview
                      </Typography>

                      <Box
                        component="img"
                        src={sparkImagePreview}
                        alt="Selected Spark"
                        sx={{
                          width: '100%',
                          maxWidth: 300,
                          maxHeight: 220,
                          objectFit: 'contain',
                          borderRadius: 2,
                          display: 'block',
                          border: '1px solid',
                          borderColor: 'divider',
                        }}
                      />

                      <Button
                        color="error"
                        size="small"
                        startIcon={<DeleteIcon />}
                        onClick={() => setSparkImage(null)}
                        sx={{ mt: 1 }}
                      >
                        Remove Selected Image
                      </Button>
                    </Box>
                  )}

                  {/* EXISTING IMAGE WHILE EDITING */}
                  {editingSparkId &&
                    !sparkImage &&
                    sparks.find((s) => s._id === editingSparkId)?.image && (
                      <Box mt={2}>
                        <Typography variant="body2" mb={1}>
                          Current Image
                        </Typography>

                        <Box
                          component="img"
                          src={getImageUrl(
                            sparks.find((s) => s._id === editingSparkId).image
                          )}
                          alt="Current Spark"
                          sx={{
                            width: '100%',
                            maxWidth: 300,
                            maxHeight: 220,
                            objectFit: 'contain',
                            borderRadius: 2,
                          }}
                        />

                        <Typography
                          variant="caption"
                          display="block"
                          color="text.secondary"
                          mt={1}
                        >
                          Upload another image to replace this image.
                        </Typography>
                      </Box>
                    )}
                </Grid>

                {/* BUTTONS */}
                <Grid
                  size={{ xs: 12 }}
                  display="flex"
                  gap={1}
                  flexWrap="wrap"
                >
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={saveSpark}
                    disabled={savingSpark}
                  >
                    {savingSpark
                      ? 'Saving...'
                      : editingSparkId
                        ? 'Save Changes'
                        : 'Add Spark'}
                  </Button>

                  {editingSparkId && (
                    <Button
                      variant="outlined"
                      color="inherit"
                      startIcon={<CloseIcon />}
                      onClick={resetSparkForm}
                    >
                      Cancel
                    </Button>
                  )}
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* SPARK LIST */}
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} mb={2}>
                Spark of the Day – Scheduled Quotes
              </Typography>

              <TableContainer
                component={Paper}
                variant="outlined"
                sx={{ overflowX: 'auto' }}
              >
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Date</strong></TableCell>
                      <TableCell><strong>Quote</strong></TableCell>
                      <TableCell><strong>Image</strong></TableCell>
                      <TableCell><strong>Author</strong></TableCell>
                      <TableCell><strong>Category</strong></TableCell>
                      <TableCell align="center">
                        <strong>Action</strong>
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {sparks.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center">
                          No Spark quotes added yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      sparks.map((spark) => (
                        <TableRow key={spark._id} hover>
                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                            {dayjs(spark.date, 'YYYY-MM-DD').format(
                              'DD MMM YYYY'
                            )}
                          </TableCell>

                          <TableCell
                            sx={{
                              minWidth: 220,
                              maxWidth: 350,
                              whiteSpace: 'pre-wrap',
                              overflowWrap: 'anywhere',
                            }}
                          >
                            {spark.quote}
                          </TableCell>

                          <TableCell>
                            {spark.image ? (
                              <Box
                                component="img"
                                src={getImageUrl(spark.image)}
                                alt="Spark"
                                sx={{
                                  width: 75,
                                  height: 55,
                                  objectFit: 'cover',
                                  borderRadius: 1,
                                }}
                              />
                            ) : (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                No image
                              </Typography>
                            )}
                          </TableCell>

                          <TableCell>
                            {spark.author || '-'}
                          </TableCell>

                          <TableCell>
                            {spark.category || '-'}
                          </TableCell>

                          <TableCell align="center">
                            <IconButton
                              color="primary"
                              title="Edit"
                              onClick={() => editSpark(spark)}
                            >
                              <EditIcon />
                            </IconButton>

                            <IconButton
                              color="error"
                              title="Delete"
                              onClick={() => deleteSpark(spark._id)}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Box>
      )}
    </Box>
  );
};

export default Settings;
