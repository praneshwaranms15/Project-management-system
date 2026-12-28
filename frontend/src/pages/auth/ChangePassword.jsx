import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  TextField, Button, Alert, CircularProgress,
} from '@mui/material';
import { changePassword } from '../../services/authService';
import { setMustChangePassword } from '../../redux/slices/authSlice';
import { useSnackbar } from 'notistack';
import AuthLayout from '../../layouts/AuthLayout';

const ChangePassword = () => {
  const { mustChangePassword } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    setError('');
    try {
      await changePassword({
        currentPassword: data.currentPassword || '',
        newPassword: data.newPassword,
      });
      dispatch(setMustChangePassword(false));
      enqueueSnackbar('Password changed successfully', { variant: 'success' });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={mustChangePassword ? 'Set a new password' : 'Change password'}
      subtitle={
        mustChangePassword
          ? 'For security, you must change your password before using the dashboard.'
          : 'Choose a strong password you have not used before.'
      }
    >
      {mustChangePassword && (
        <Alert severity="info" sx={{ mb: 2 }}>
          First login requires a password change.
        </Alert>
      )}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {!mustChangePassword && (
          <TextField
            fullWidth
            label="Current password"
            type="password"
            margin="normal"
            {...register('currentPassword', { required: 'Required' })}
            error={!!errors.currentPassword}
          />
        )}
        <TextField
          fullWidth
          label="New password"
          type="password"
          margin="normal"
          {...register('newPassword', {
            required: 'Required',
            minLength: { value: 8, message: 'Min 8 characters' },
            pattern: {
              value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])/,
              message: 'Need uppercase, lowercase, number & special character',
            },
          })}
          error={!!errors.newPassword}
          helperText={errors.newPassword?.message}
        />
        <TextField
          fullWidth
          label="Confirm password"
          type="password"
          margin="normal"
          {...register('confirmPassword', {
            required: 'Required',
            validate: (v) => v === watch('newPassword') || 'Passwords do not match',
          })}
          error={!!errors.confirmPassword}
          helperText={errors.confirmPassword?.message}
        />
        <Button fullWidth type="submit" variant="contained" size="large" disabled={loading} sx={{ mt: 3, py: 1.25 }}>
          {loading ? <CircularProgress size={24} color="inherit" /> : 'Update password'}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default ChangePassword;
