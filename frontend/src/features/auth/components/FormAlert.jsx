import { Alert } from '@mui/material';

/**
 * Mensaje de error o aviso del módulo. Se oculta solo cuando no hay texto.
 */
export function FormAlert({ severity = 'error', children, onClose }) {
  if (!children) return null;

  return (
    <Alert
      severity={severity}
      onClose={onClose}
      sx={{ mb: 2 }}
      variant="outlined"
    >
      {children}
    </Alert>
  );
}
