import { useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  Box, TextField, Button, Alert, Link, CircularProgress, Stepper, Step, StepLabel,
} from '@mui/material';
import { forgotPassword, resetPassword } from '../../services/authService';
import { setTheme } from '../../redux/slices/themeSlice';
import AuthLayout from '../../layouts/AuthLayout';

const steps = ['Enter email', 'Verify OTP', 'Done'];

const ForgotPassword = () => {
  const dispatch = useDispatch();
  useEffect(() => { dispatch(setTheme('dark')); }, [dispatch]);
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState: { errors } } = useForm();

  const sendOtp = async (data) => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await forgotPassword(data.email);
      setEmail(data.email);
      setMessage(res.data?.message || 'OTP sent to your email');
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP. Check that the backend is running and the email exists.');
    } finally {
      setLoading(false);
    }
  };

  const reset = async (data) => {
    setLoading(true);
    setError('');
    try {
      await resetPassword({ email, otp: data.otp, newPassword: data.newPassword });
      setMessage('Password reset successfully. You can now log in.');
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const titles = {
    1: { title: 'Forgot password', subtitle: 'We will email you a one-time code (OTP) via SMTP.' },
    2: { title: 'Enter OTP', subtitle: `Code sent to ${email}` },
    3: { title: 'Password updated', subtitle: 'Your password has been reset.' },
  };

  return (
    <AuthLayout title={titles[step].title} subtitle={titles[step].subtitle}>
      <Stepper activeStep={step - 1} alternativeLabel sx={{ mb: 3 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {step === 1 && (
        <form onSubmit={handleSubmit(sendOtp)} noValidate>
          <TextField
            fullWidth
            label="Work email"
            type="email"
            margin="normal"
            autoFocus
            autoComplete="email"
            {...register('email', {
              required: 'Email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
            })}
            error={!!errors.email}
            helperText={errors.email?.message || 'Must match an employee email in the system'}
          />
          <Button fullWidth type="submit" variant="contained" size="large" disabled={loading} sx={{ mt: 2, py: 1.25 }}>
            {loading ? <CircularProgress size={24} color="inherit" /> : 'Send OTP'}
          </Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleSubmit(reset)} noValidate>
          <TextField
            fullWidth
            label="OTP code"
            margin="normal"
            autoFocus
            inputProps={{ maxLength: 6 }}
            {...register('otp', { required: 'OTP is required' })}
            error={!!errors.otp}
            helperText={errors.otp?.message}
          />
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
              validate: (v) => v === watch('newPassword') || 'Passwords do not match',
            })}
            error={!!errors.confirmPassword}
            helperText={errors.confirmPassword?.message}
          />
          <Button fullWidth type="submit" variant="contained" size="large" disabled={loading} sx={{ mt: 2, py: 1.25 }}>
            {loading ? <CircularProgress size={24} color="inherit" /> : 'Reset password'}
          </Button>
        </form>
      )}

      {step === 3 && (
        <Button fullWidth component={RouterLink} to="/login" variant="contained" size="large" sx={{ py: 1.25 }}>
          Back to log in
        </Button>
      )}

      {step !== 3 && (
        <Box mt={2.5} textAlign="center">
          <Link component={RouterLink} to="/login" variant="body2" underline="hover" sx={{ color: '#579DFF' }}>
            Back to log in
          </Link>
        </Box>
      )}
    </AuthLayout>
  );
};

export default ForgotPassword;
