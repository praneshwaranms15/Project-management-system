import { useEffect, useState } from 'react';
import {
  Box, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Avatar, Typography, Stack, Alert, Divider, Grid,
  Chip, Tooltip, IconButton,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import dayjs from 'dayjs';
import { createEmployee } from '../../services/authService';
import { employeeService } from '../../services';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import LoadingScreen from '../../components/common/LoadingScreen';

const emptyEdit = {
  name: '',
  email: '',
  phone: '',
  department: '',
  designation: '',
  role: 'employee',
  joiningDate: '',
  isActive: true,
};

const Employees = () => {
  const { user } = useSelector((s) => s.auth);
  const [employees, setEmployees] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [viewTarget, setViewTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(emptyEdit);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [createdCreds, setCreatedCreds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const { register, handleSubmit, reset } = useForm();
  const { enqueueSnackbar } = useSnackbar();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await employeeService.getAll({ page: page + 1, limit: 10, search });
      setEmployees(data.data);
      setTotal(data.pagination?.total || 0);
    } catch {
      enqueueSnackbar('Failed to load employees', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, search]);

  const onCreate = async (data) => {
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(data).forEach(([k, v]) => { if (v) formData.append(k, v); });
      if (profileImage) formData.append('profileImage', profileImage);
      const res = await createEmployee(formData);
      const created = res.data.data;
      setCreateOpen(false);
      reset();
      setProfileImage(null);
      setCreatedCreds({
        name: created.name,
        email: created.email,
        username: created.username,
        password: created.temporaryPassword,
        loginUrl: created.loginUrl,
        emailSent: created.emailSent,
      });
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Failed to create employee', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (row) => {
    setEditTarget(row);
    setEditForm({
      name: row.name || '',
      email: row.email || '',
      phone: row.phone || '',
      department: row.department || '',
      designation: row.designation || '',
      role: row.role || 'employee',
      joiningDate: row.joiningDate ? dayjs(row.joiningDate).format('YYYY-MM-DD') : '',
      isActive: row.isActive !== false,
    });
  };

  const onEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    try {
      await employeeService.update(editTarget._id, {
        name: editForm.name,
        phone: editForm.phone,
        department: editForm.department,
        designation: editForm.designation,
        role: editForm.role,
        joiningDate: editForm.joiningDate || undefined,
        isActive: editForm.isActive,
      });
      enqueueSnackbar('Employee updated', { variant: 'success' });
      setEditTarget(null);
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Update failed', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!deleteTarget) return;
    try {
      await employeeService.delete(deleteTarget._id);
      enqueueSnackbar(`${deleteTarget.name} has been deleted`, { variant: 'success' });
      setDeleteTarget(null);
      load();
    } catch (err) {
      enqueueSnackbar(err.response?.data?.message || 'Delete failed', { variant: 'error' });
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    enqueueSnackbar(`${label} copied`, { variant: 'info' });
  };

  const columns = [
    {
      id: 'name',
      label: 'Employee',
      render: (r) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar src={r.profileImage} sx={{ width: 30, height: 30, fontSize: 13 }}>
            {r.name?.[0]}
          </Avatar>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>{r.name}</Typography>
            <Typography variant="caption" color="text.secondary">{r.username}</Typography>
          </Box>
        </Box>
      ),
    },
    { id: 'employeeId', label: 'ID' },
    { id: 'email', label: 'Email' },
    { id: 'department', label: 'Department', render: (r) => r.department || '—' },
    { id: 'designation', label: 'Designation', render: (r) => r.designation || '—' },
    {
      id: 'role',
      label: 'Role',
      render: (r) => (
        <Chip
          label={r.role}
          size="small"
          color={r.role === 'admin' ? 'primary' : 'default'}
          sx={{ height: 22, textTransform: 'capitalize', fontSize: 11 }}
        />
      ),
    },
    {
      id: 'joiningDate',
      label: 'Joined',
      render: (r) => (r.joiningDate ? dayjs(r.joiningDate).format('MMM D, YYYY') : '—'),
    },
    {
      id: 'isActive',
      label: 'Status',
      render: (r) => (
        <Chip
          label={r.isActive ? 'Active' : 'Inactive'}
          size="small"
          color={r.isActive ? 'success' : 'default'}
          sx={{ height: 22, fontSize: 11 }}
        />
      ),
    },
    {
      id: 'actions',
      label: 'Actions',
      render: (r) => {
        const isSelf = r._id === user?._id;
        return (
          <Stack direction="row" spacing={0.5}>
            <Tooltip title="View">
              <IconButton size="small" color="info" onClick={() => setViewTarget(r)}>
                <VisibilityIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Edit">
              <IconButton size="small" color="primary" onClick={() => openEdit(r)}>
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title={isSelf ? 'Cannot delete yourself' : 'Delete'}>
              <span>
                <IconButton
                  size="small"
                  color="error"
                  disabled={isSelf}
                  onClick={() => setDeleteTarget(r)}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        );
      },
    },
  ];

  if (loading && !employees.length) return <LoadingScreen />;

  const detailRow = (label, value) => (
    <Grid size={{ xs: 12, sm: 6 }} key={label}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>{value || '—'}</Typography>
    </Grid>
  );

  return (
    <Box>
      <PageHeader
        title="Employees"
        breadcrumbs={[{ label: 'Employees' }]}
        action={
          <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)}>
            Create Employee
          </Button>
        }
      />

      <Alert severity="info" sx={{ mb: 2, py: 0.5 }}>
        When you create an employee, the system auto-generates a username and password and emails them.
        The employee logs in with those credentials and must change the password on first login.
      </Alert>

      <DataTable
        columns={columns}
        rows={employees}
        page={page}
        rowsPerPage={10}
        total={total}
        onPageChange={setPage}
        search={search}
        onSearch={(v) => { setSearch(v); setPage(0); }}
        searchPlaceholder="Search employees..."
      />

      {/* Create */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onCreate)}>
          <DialogTitle>Create Employee</DialogTitle>
          <DialogContent>
            <Alert severity="info" sx={{ mb: 1 }}>
              You do not set a password. Username and a secure password are generated automatically and emailed to the employee.
            </Alert>
            <TextField fullWidth label="Employee Name" margin="dense" size="small" {...register('name', { required: true })} />
            <TextField fullWidth label="Email (login credentials sent here)" type="email" margin="dense" size="small" {...register('email', { required: true })} />
            <TextField fullWidth label="Phone" margin="dense" size="small" {...register('phone')} />
            <TextField fullWidth label="Department" margin="dense" size="small" {...register('department')} />
            <TextField fullWidth label="Designation" margin="dense" size="small" {...register('designation')} />
            <TextField fullWidth label="Employee ID" margin="dense" size="small" {...register('employeeId', { required: true })} />
            <TextField fullWidth select label="Role" margin="dense" size="small" defaultValue="employee" {...register('role')}>
              <MenuItem value="employee">Employee</MenuItem>
              <MenuItem value="admin">Admin</MenuItem>
            </TextField>
            <TextField
              fullWidth
              label="Joining Date"
              type="date"
              margin="dense"
              size="small"
              InputLabelProps={{ shrink: true }}
              {...register('joiningDate')}
            />
            <Button variant="outlined" component="label" size="small" sx={{ mt: 1 }}>
              Upload Profile Image
              <input type="file" hidden accept="image/*" onChange={(e) => setProfileImage(e.target.files[0])} />
            </Button>
            {profileImage && (
              <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>{profileImage.name}</Typography>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Creating...' : 'Create & Send Login'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Credentials after create */}
      <Dialog open={!!createdCreds} onClose={() => setCreatedCreds(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Employee Created — Login Credentials</DialogTitle>
        <DialogContent>
          {/*<Alert severity="success" sx={{ mb: 2 }}>
            Account created for <strong>{createdCreds?.name}</strong>. Credentials were emailed to{' '}
            <strong>{createdCreds?.email}</strong>. Share these if the email is delayed.
          </Alert>*/}
          <Alert
            severity={createdCreds?.emailSent ? 'success' : 'warning'}
            sx={{ mb: 2 }}
          >
            {createdCreds?.emailSent ? (
              <>
                Account created for <strong>{createdCreds?.name}</strong>.
                Credentials were successfully sent to{' '}
                <strong>{createdCreds?.email}</strong>.
              </>
            ) : (
              <>
                Account created for <strong>{createdCreds?.name}</strong>,
                but the welcome email could not be sent to{' '}
                <strong>{createdCreds?.email}</strong>.
                Share the temporary credentials below securely with the employee.
              </>
            )}
          </Alert>
          {[
            { label: 'Username', value: createdCreds?.username },
            { label: 'Password', value: createdCreds?.password },
            { label: 'Login URL', value: createdCreds?.loginUrl },
          ].map((row) => (
            <Box
              key={row.label}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                bgcolor: 'action.hover',
                borderRadius: 1,
                px: 1.5,
                py: 1,
                mb: 1,
              }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary">{row.label}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                  {row.value}
                </Typography>
              </Box>
              <IconButton size="small" onClick={() => copyText(row.value, row.label)}>
                <ContentCopyIcon fontSize="small" />
              </IconButton>
            </Box>
          ))}
          <Typography variant="caption" color="text.secondary">
            Employee must change password on first login.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setCreatedCreds(null)}>Done</Button>
        </DialogActions>
      </Dialog>

      {/* View */}
      <Dialog open={!!viewTarget} onClose={() => setViewTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Employee Details</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Avatar src={viewTarget?.profileImage} sx={{ width: 56, height: 56 }}>
              {viewTarget?.name?.[0]}
            </Avatar>
            <Box>
              <Typography variant="h6">{viewTarget?.name}</Typography>
              <Typography variant="body2" color="text.secondary">{viewTarget?.email}</Typography>
            </Box>
          </Box>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={1.5}>
            {detailRow('Employee ID', viewTarget?.employeeId)}
            {detailRow('Username', viewTarget?.username)}
            {detailRow('Phone', viewTarget?.phone)}
            {detailRow('Department', viewTarget?.department)}
            {detailRow('Designation', viewTarget?.designation)}
            {detailRow('Role', viewTarget?.role)}
            {detailRow('Status', viewTarget?.isActive ? 'Active' : 'Inactive')}
            {detailRow(
              'Joined',
              viewTarget?.joiningDate ? dayjs(viewTarget.joiningDate).format('MMM D, YYYY') : '—'
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewTarget(null)}>Close</Button>
          <Button
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={() => {
              openEdit(viewTarget);
              setViewTarget(null);
            }}
          >
            Edit
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit */}
      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Employee</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth label="Name" margin="dense" size="small"
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
          />
          <TextField
            fullWidth label="Email" margin="dense" size="small"
            value={editForm.email}
            disabled
            helperText="Email cannot be changed (used for login identity)"
          />
          <TextField
            fullWidth label="Phone" margin="dense" size="small"
            value={editForm.phone}
            onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
          />
          <TextField
            fullWidth label="Department" margin="dense" size="small"
            value={editForm.department}
            onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
          />
          <TextField
            fullWidth label="Designation" margin="dense" size="small"
            value={editForm.designation}
            onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
          />
          <TextField
            fullWidth select label="Role" margin="dense" size="small"
            value={editForm.role}
            onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
            disabled={editTarget?._id === user?._id}
          >
            <MenuItem value="employee">Employee</MenuItem>
            <MenuItem value="admin">Admin</MenuItem>
          </TextField>
          <TextField
            fullWidth label="Joining Date" type="date" margin="dense" size="small"
            InputLabelProps={{ shrink: true }}
            value={editForm.joiningDate}
            onChange={(e) => setEditForm({ ...editForm, joiningDate: e.target.value })}
          />
          <TextField
            fullWidth select label="Status" margin="dense" size="small"
            value={editForm.isActive ? 'active' : 'inactive'}
            onChange={(e) => setEditForm({ ...editForm, isActive: e.target.value === 'active' })}
            disabled={editTarget?._id === user?._id}
          >
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditTarget(null)}>Cancel</Button>
          <Button variant="contained" onClick={onEdit} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete Employee</DialogTitle>
        <DialogContent>
          <Typography>
            Delete <strong>{deleteTarget?.name}</strong>
            {deleteTarget?.employeeId ? ` (${deleteTarget.employeeId})` : ''}?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Their account will be deactivated and they cannot log in.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={onDelete}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Employees;
