import { createTheme } from '@mui/material/styles';

// MUTHURA.IN logo palette — navy, royal blue, teal/cyan on dark surfaces
const brand = {
  navy: '#0B1F3A',
  navyDeep: '#071526',
  royal: '#1A4F9C',
  blue: '#2B6CB0',
  teal: '#00A8C5',
  tealLight: '#2DD4E8',
  bg: '#0A1628',
  paper: '#0F2137',
  elevated: '#152A45',
  border: 'rgba(45, 212, 232, 0.12)',
  text: '#E8F1F8',
  textMuted: '#8BA3B8',
};

export const getTheme = (mode) => {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? brand.teal : brand.royal,
        light: isDark ? brand.tealLight : '#3B82C4',
        dark: isDark ? '#008BA3' : brand.navy,
        contrastText: isDark ? brand.navyDeep : '#fff',
      },
      secondary: {
        main: isDark ? brand.blue : brand.navy,
      },
      background: {
        default: isDark ? brand.bg : '#F4F7FB',
        paper: isDark ? brand.paper : '#FFFFFF',
      },
      text: {
        primary: isDark ? brand.text : brand.navy,
        secondary: isDark ? brand.textMuted : '#5A6F86',
      },
      divider: isDark ? brand.border : 'rgba(11, 31, 58, 0.1)',
      success: { main: '#22C55E' },
      warning: { main: '#F5A524' },
      error: { main: '#F87168' },
      info: { main: brand.teal },
      action: {
        hover: isDark ? 'rgba(0, 168, 197, 0.08)' : 'rgba(11, 31, 58, 0.04)',
        selected: isDark ? 'rgba(0, 168, 197, 0.16)' : 'rgba(26, 79, 156, 0.1)',
      },
    },
    typography: {
      fontFamily: '"Inter", "Segoe UI", "Roboto", "Helvetica", "Arial", sans-serif',
      h4: { fontWeight: 700, letterSpacing: '-0.02em' },
      h5: { fontWeight: 700, letterSpacing: '-0.01em' },
      h6: { fontWeight: 600 },
      button: { fontWeight: 600 },
    },
    shape: { borderRadius: 8 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: isDark ? brand.bg : '#F4F7FB',
            color: isDark ? brand.text : brand.navy,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 6,
            boxShadow: 'none',
            '&:hover': { boxShadow: 'none' },
          },
          containedPrimary: {
            backgroundColor: isDark ? brand.teal : brand.royal,
            color: isDark ? brand.navyDeep : '#fff',
            '&:hover': {
              backgroundColor: isDark ? brand.tealLight : brand.navy,
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            backgroundColor: isDark ? brand.paper : '#fff',
            border: `1px solid ${isDark ? brand.border : 'rgba(11,31,58,0.08)'}`,
            boxShadow: 'none',
            borderRadius: 10,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            backgroundColor: isDark ? brand.paper : '#fff',
            color: isDark ? brand.text : brand.navy,
            borderBottom: `1px solid ${isDark ? brand.border : 'rgba(11,31,58,0.08)'}`,
            boxShadow: 'none',
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundImage: 'none',
            backgroundColor: isDark ? brand.navyDeep : '#fff',
            borderRight: `1px solid ${isDark ? brand.border : 'rgba(11,31,58,0.08)'}`,
          },
        },
      },
      MuiTextField: {
        defaultProps: { variant: 'outlined' },
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              backgroundColor: isDark ? brand.elevated : '#fff',
              borderRadius: 6,
            },
          },
        },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            '& .MuiTableCell-head': {
              fontWeight: 700,
              color: isDark ? brand.textMuted : '#5A6F86',
              backgroundColor: isDark ? brand.elevated : '#F4F7FB',
            },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: { borderRadius: 6 },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600 },
        },
      },
    },
  });
};
