import { useMemo, useState } from 'react';
import { Box, Button, Container, CssBaseline, Typography } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';

export default function App() {
  const [darkMode, setDarkMode] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: darkMode ? 'dark' : 'light',
          primary: { main: darkMode ? '#82dfb4' : '#176547' },
        },
        typography: { fontFamily: 'system-ui, sans-serif' },
      }),
    [darkMode],
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <Container maxWidth="md" className="koin-shell">
        <Box component="header" className="koin-header">
          <Typography component="span" color="primary" fontWeight={800}>
            KOIN
          </Typography>
          <Button
            type="button"
            variant="outlined"
            aria-pressed={darkMode}
            onClick={() => setDarkMode((active) => !active)}
          >
            Modo oscuro
          </Button>
        </Box>
        <Box component="main" className="koin-main">
          <Typography component="h1" className="koin-title">
            Finanzas personales
          </Typography>
          <Typography color="text.secondary" className="koin-description">
            Ingresos, gastos y presupuestos mensuales en un solo lugar.
          </Typography>
        </Box>
      </Container>
    </ThemeProvider>
  );
}
