import { useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { useAuth } from '../AuthContext.jsx';
import { AuthShell } from '../components/AuthShell.jsx';
import { AuthLoading } from '../components/AuthLoading.jsx';
import { DeleteAccountDialog } from '../components/DeleteAccountDialog.jsx';
import { FormAlert } from '../components/FormAlert.jsx';
import { ProfileForm } from '../components/ProfileForm.jsx';

function initials(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'K';
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('');
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(date);
}

function budgetLabel(baseBudget, currency) {
  if (baseBudget === null || baseBudget === undefined || baseBudget === '') {
    return 'Sin presupuesto base';
  }
  return `Presupuesto base: ${baseBudget} ${currency}`;
}

export function ProfilePage() {
  const {
    status,
    user,
    notice,
    error,
    pending,
    logout,
    deleteAccount,
    clearNotice,
    clearError,
  } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (status === 'loading') {
    return <AuthLoading label="Cargando tu perfil…" />;
  }

  if (!user) {
    return (
      <AuthShell title="Sesión no disponible" subtitle="Vuelve a iniciar sesión para continuar.">
        <Typography variant="body2" color="text.secondary">
          No encontramos los datos de tu perfil. Cierra esta vista e inicia sesión de nuevo.
        </Typography>
      </AuthShell>
    );
  }

  async function handleDelete() {
    const deleted = await deleteAccount();
    if (deleted) setDeleteOpen(false);
  }

  return (
    <AuthShell
      title="Tu cuenta"
      subtitle="Administra tus datos personales y la configuración financiera."
      maxWidth={760}
      footer={(
        <Typography variant="caption" color="text.secondary">
          La moneda base se aplica a tus movimientos y presupuestos.
        </Typography>
      )}
    >
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Avatar
            sx={{
              width: 56,
              height: 56,
              fontWeight: 800,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
            aria-hidden="true"
          >
            {initials(user.name)}
          </Avatar>

          <Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }} noWrap>
              {user.name}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {user.email}
            </Typography>
          </Box>

          <Button variant="outlined" onClick={logout}>
            Cerrar sesión
          </Button>
        </Box>

        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip size="small" label={`Moneda: ${user.currency}`} />
          <Chip size="small" label={budgetLabel(user.baseBudget, user.currency)} />
        </Stack>

        <FormAlert severity="success" onClose={clearNotice}>
          {notice}
        </FormAlert>
        <FormAlert severity="error" onClose={clearError}>
          {error}
        </FormAlert>

        <Divider />

        <Box component="section" aria-labelledby="profile-data-title">
          <Typography id="profile-data-title" variant="subtitle1" sx={{ fontWeight: 800 }}>
            Datos personales
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Actualiza tu nombre, la moneda base y el presupuesto de referencia.
          </Typography>
          <ProfileForm />
        </Box>

        <Divider />

        <Box component="section" aria-labelledby="profile-security-title">
          <Typography id="profile-security-title" variant="subtitle1" sx={{ fontWeight: 800 }}>
            Cuenta y seguridad
          </Typography>

          <Stack spacing={1} sx={{ mb: 2 }}>
            <Typography variant="body2">
              <strong>Correo:</strong> {user.email}
            </Typography>
            <Typography variant="body2">
              <strong>Miembro desde:</strong> {formatDate(user.createdAt)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              La sesión se valida contra el servidor y expira automáticamente. Al cerrar
              sesión se borra el token de este dispositivo.
            </Typography>
          </Stack>

          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'error.main',
            }}
          >
            <Typography variant="subtitle2" color="error" sx={{ fontWeight: 800 }}>
              Eliminar cuenta
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Se borrarán tu perfil, movimientos, presupuestos y categorías. Esta acción
              no se puede deshacer.
            </Typography>
            <Button
              color="error"
              variant="outlined"
              onClick={() => setDeleteOpen(true)}
              disabled={pending}
            >
              Eliminar mi cuenta
            </Button>
          </Box>
        </Box>
      </Stack>

      <DeleteAccountDialog
        open={deleteOpen}
        email={user.email}
        pending={pending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </AuthShell>
  );
}
