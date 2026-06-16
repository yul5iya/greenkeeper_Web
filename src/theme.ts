import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1f7a4d' },
    secondary: { main: '#5161a5' },
    success: { main: '#2e7d32' },
    warning: { main: '#b26a00' },
    error: { main: '#b3261e' },
    background: { default: '#f6f8f7', paper: '#ffffff' },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", Roboto, Arial, sans-serif',
    h1: { letterSpacing: 0 },
    h2: { letterSpacing: 0 },
    h3: { letterSpacing: 0 },
    h4: { letterSpacing: 0 },
    h5: { letterSpacing: 0 },
    h6: { letterSpacing: 0 },
    button: { textTransform: 'none', letterSpacing: 0 },
  },
});
