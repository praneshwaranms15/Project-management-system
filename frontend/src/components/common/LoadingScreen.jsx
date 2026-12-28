import { Box, CircularProgress } from '@mui/material';

const LoadingScreen = () => (
  <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
    <CircularProgress />
  </Box>
);

export default LoadingScreen;
