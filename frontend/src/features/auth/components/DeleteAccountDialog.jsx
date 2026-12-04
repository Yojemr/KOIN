import { useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material';

const CONFIRMATION = 'ELIMINAR';

/**
 * Confirmación explícita para una acción irreversible.
 * Exige escribir ELIMINAR para evitar borrados accidentales.
 */
export function DeleteAccountDialog({
  open,
  email,
  pending,
  onClose,
  onConfirm,
}) {
  const [confirmation, setConfirmation] = useState('');

  useEffect(() => {
    if (open) setConfirmation('');
  }, [open]);

  const canDelete = confirmation.trim().toUpperCase() === CONFIRMATION && !pending;

  return (
    <Dialog
      open={open}
      onClose={pending ? undefined : onClose}
      aria-labelledby="delete-account-title"
      aria-describedby="delete-account-description"
      fullWidth
      maxWidth="xs"
    >
      <DialogTitle id="delete-account-title">Eliminar mi cuenta</DialogTitle>
      <DialogContent>
        <DialogContentText id="delete-account-description" sx={{ mb: 2 }}>
          Se eliminarán de forma permanente tu cuenta{email ? ` (${email})` : ''}, tus
          movimientos, presupuestos y categorías. Esta acción no se puede deshacer.
        </DialogContentText>
        <TextField
          autoFocus
          fullWidth
          label={`Escribe ${CONFIRMATION} para confirmar`}
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          disabled={pending}
          autoComplete="off"
          spellCheck={false}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={pending}>
          Cancelar
        </Button>
        <Button
          color="error"
          variant="contained"
          onClick={onConfirm}
          disabled={!canDelete}
          aria-busy={pending}
        >
          {pending ? 'Eliminando…' : 'Eliminar cuenta'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
