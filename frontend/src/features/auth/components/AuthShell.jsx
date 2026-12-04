import { Box, Paper, Stack, Typography } from '@mui/material';
import '../auth.css';

/**
 * Contenedor visual compartido por las pantallas del módulo.
 * Mantiene el ancho, el espaciado y la jerarquía tipográfica.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  maxWidth = 480,
  brand = 'KOIN',
}) {
  return (
    <Box
      className="koin-auth"
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        px: { xs: 2, sm: 3 },
        py: { xs: 4, sm: 8 },
        bgcolor: 'background.default',
      }}
    >
      <Box sx={{ width: '100%', maxWidth }}>
        <Paper
          component="section"
          elevation={0}
          sx={{
            p: { xs: 3, sm: 4 },
            borderRadius: 4,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Stack spacing={0.5} sx={{ mb: 3 }}>
            {brand && (
              <Typography
                component="p"
                variant="overline"
                color="primary"
                sx={{ fontWeight: 800, letterSpacing: '0.16em' }}
              >
                {brand}
              </Typography>
            )}
            <Typography component="h1" variant="h5" sx={{ fontWeight: 800 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Stack>

          {children}
        </Paper>

        {footer && (
          <Box sx={{ mt: 2, textAlign: 'center' }}>{footer}</Box>
        )}
      </Box>
    </Box>
  );
}
