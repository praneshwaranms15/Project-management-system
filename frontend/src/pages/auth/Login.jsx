import { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  Box, TextField, Button, Alert, Link, CircularProgress, InputAdornment,
} from '@mui/material';
import { login, clearError } from '../../redux/slices/authSlice';
import { setTheme } from '../../redux/slices/themeSlice';
import AuthLayout from '../../layouts/AuthLayout';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  useEffect(() => {
    dispatch(setTheme('dark'));
  }, [dispatch]);

  const onSubmit = async (data) => {
    const result = await dispatch(login(data));
    if (login.fulfilled.match(result)) {
      if (result.payload.mustChangePassword) {
        navigate('/change-password');
      } else {
        navigate('/dashboard');
      }
    }
  };

  return (
    <AuthLayout
      title="Log in to your account"
      subtitle="Enter your credentials to access the workspace."
    >
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => dispatch(clearError())}>
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <TextField
          fullWidth
          label="Username"
          margin="normal"
          autoComplete="username"
          autoFocus
          {...register('username', { required: 'Username is required' })}
          error={!!errors.username}
          helperText={errors.username?.message}
        />
        <TextField
          fullWidth
          label="Password"
          type={showPassword ? 'text' : 'password'}
          margin="normal"
          autoComplete="current-password"
          {...register('password', { required: 'Password is required' })}
          error={!!errors.password}
          helperText={errors.password?.message}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <Button
                    size="small"
                    onClick={() => setShowPassword(!showPassword)}
                    sx={{ minWidth: 0, px: 1, color: 'text.secondary' }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </Button>
                </InputAdornment>
              ),
            },
          }}

        />
        <Box sx={{ textAlign: 'right', mt: 0.5 }}>
          <Link
            component={RouterLink}
            to="/forgot-password"
            variant="body2"
            underline="hover"
            sx={{ color: '#00A8C5' }}
          >
            Forgot password?
          </Link>
        </Box>
        <Button
          fullWidth
          type="submit"
          variant="contained"
          size="large"
          disabled={loading}
          sx={{ mt: 3, py: 1.25 }}
        >
          {loading ? <CircularProgress size={24} color="inherit" /> : 'Log in'}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Login;
