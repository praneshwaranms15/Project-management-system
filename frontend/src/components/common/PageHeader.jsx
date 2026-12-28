import { Box, Typography, Breadcrumbs, Link as MuiLink } from '@mui/material';
import { Link } from 'react-router-dom';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';

const PageHeader = ({ title, breadcrumbs = [], action }) => (
  <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
    <Box>
      {breadcrumbs.length > 0 && (
        <Breadcrumbs separator={<NavigateNextIcon fontSize="small" />} sx={{ mb: 0.5 }}>
          <MuiLink component={Link} to="/dashboard" underline="hover" color="inherit" variant="body2">
            Home
          </MuiLink>
          {breadcrumbs.map((b, i) =>
            b.to ? (
              <MuiLink key={i} component={Link} to={b.to} underline="hover" color="inherit" variant="body2">
                {b.label}
              </MuiLink>
            ) : (
              <Typography key={i} variant="body2" color="text.primary">
                {b.label}
              </Typography>
            )
          )}
        </Breadcrumbs>
      )}
      <Typography variant="h5">{title}</Typography>
    </Box>
    {action && <Box>{action}</Box>}
  </Box>
);

export default PageHeader;
