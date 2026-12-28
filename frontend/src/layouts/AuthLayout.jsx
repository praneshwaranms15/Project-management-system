import { Box, Typography, Stack } from '@mui/material';

const features = [
  'Attendance & timesheets (Mon–Sat)',
  'Tasks, projects & Kanban boards',
  'Leave management & approvals',
  'Reports, performance & analytics',
];

const AuthLayout = ({ children, title, subtitle }) => (
  <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: '#0A1628' }}>
    <Box
      sx={{
        display: { xs: 'none', md: 'flex' },
        width: '44%',
        minHeight: '100vh',
        flexDirection: 'column',
        justifyContent: 'space-between',
        px: 7,
        py: 6,
        background: 'linear-gradient(160deg, #071526 0%, #0B1F3A 45%, #0F2137 100%)',
        color: '#E8F1F8',
        borderRight: '1px solid rgba(0,168,197,0.15)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(0,168,197,0.14), transparent 40%), radial-gradient(circle at 80% 80%, rgba(26,79,156,0.2), transparent 35%)',
          pointerEvents: 'none',
        }}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, position: 'relative' }}>
        <Box
          component="img"
          src="/logo.png"
          alt="MUTHURA.IN"
          sx={{ width: 52, height: 52, objectFit: 'contain', borderRadius: '50%' }}
        />
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#E8F1F8', lineHeight: 1.2 }}>
            MUTHURA.IN
          </Typography>
          <Typography variant="caption" sx={{ color: '#00A8C5', fontWeight: 600 }}>
            Connecting People, Creating Solutions
          </Typography>
        </Box>
      </Box>

      <Box sx={{ position: 'relative', maxWidth: 440 }}>
        <Typography
          variant="overline"
          sx={{ color: '#00A8C5', fontWeight: 700, letterSpacing: 1.2 }}
        >
          WORK MANAGEMENT
        </Typography>
        <Typography
          variant="h3"
          sx={{
            fontWeight: 800,
            lineHeight: 1.2,
            mb: 2,
            color: '#F8FAFC',
            letterSpacing: '-0.03em',
            fontSize: { md: '2.35rem' },
          }}
        >
          Plan, track, and deliver work like a pro
        </Typography>
        <Typography variant="body1" sx={{ color: '#8BA3B8', mb: 4, lineHeight: 1.7 }}>
          Professional workspace for attendance, projects, tasks, and team performance.
        </Typography>

        <Stack spacing={1.75}>
          {features.map((text) => (
            <Box key={text} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: '#00A8C5',
                  flexShrink: 0,
                }}
              />
              <Typography variant="body2" sx={{ color: '#E8F1F8', fontWeight: 500 }}>
                {text}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Box>

      <Typography variant="caption" sx={{ color: '#5A7A94', position: 'relative' }}>
        Working days: Monday – Saturday
      </Typography>
    </Box>

    <Box
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: { xs: 2.5, sm: 4 },
        py: 4,
        bgcolor: '#0A1628',
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 420 }}>
        <Box
          sx={{
            display: { xs: 'flex', md: 'none' },
            alignItems: 'center',
            gap: 1.5,
            mb: 3,
          }}
        >
          <Box
            component="img"
            src="/logo.png"
            alt="MUTHURA.IN"
            sx={{ width: 40, height: 40, objectFit: 'contain', borderRadius: '50%' }}
          />
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#E8F1F8' }}>
            MUTHURA.IN
          </Typography>
        </Box>

        {title && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#F8FAFC', mb: 0.5 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" sx={{ color: '#8BA3B8' }}>
                {subtitle}
              </Typography>
            )}
          </Box>
        )}

        <Box
          sx={{
            bgcolor: '#0F2137',
            borderRadius: 2,
            border: '1px solid rgba(0,168,197,0.15)',
            p: { xs: 3, sm: 4 },
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  </Box>
);

export default AuthLayout;
