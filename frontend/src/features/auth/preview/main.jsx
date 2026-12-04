import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Box,
  Button,
  CssBaseline,
  Typography,
} from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { AuthProvider } from '../AuthContext.jsx';
import { AuthFlow } from '../AuthFlow.jsx';

/**
 * Vista previa aislada del módulo de autenticación.
 *
 * No forma parte de la navegación final: permite probar el módulo sin tocar
 * `App.jsx` ni los archivos compartidos. Se sirve en `/auth-preview.html`.
 */
function Preview() {
  const [darkMode, setDarkMode] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  );

  const theme = useMemo(
    () => createTheme({
      palette: {
        mode: darkMode ? 'dark' : 'light',
        primary: { main: darkMode ? '#82dfb4' : '#176547' },
      },
      typography: { fontFamily: 'system-ui, sans-serif' },
      shape: { borderRadius: 12 },
    }),
    [darkMode],
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />

      <Box
        sx={{
          position: 'fixed',
          right: 12,
          bottom: 12,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Typography
          variant="caption"
          sx={{
            display: { xs: 'none', sm: 'block' },
            px: 1,
            py: 0.5,
            borderRadius: 1,
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          Vista previa · auth
        </Typography>
        <Button
          size="small"
          variant="outlined"
          aria-pressed={darkMode}
          onClick={() => setDarkMode((current) => !current)}
        >
          {darkMode ? 'Tema claro' : 'Tema oscuro'}
        </Button>
      </Box>

      <AuthProvider>
        <AuthFlow />
      </AuthProvider>
    </ThemeProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
);
