import { useState } from 'react';
import {
  Box,
  Button,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAuth } from '../AuthContext.jsx';
import { validateLoginForm } from '../auth.validation.js';
import { FormAlert } from './FormAlert.jsx';
import { PasswordField } from './PasswordField.jsx';

export function LoginForm({ onShowRegister }) {
  const {
    login, pending, error, notice, clearError, clearNotice,
  } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});

  function updateField(field) {
    return (event) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => {
        if (!current[field]) return current;
        const next = { ...current };
        delete next[field];
        return next;
      });
      clearError();
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const result = validateLoginForm(form);
    setErrors(result.errors);
    if (!result.valid) return;
    await login(result.values);
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <FormAlert severity="success" onClose={clearNotice}>{notice}</FormAlert>
      <FormAlert onClose={clearError}>{error}</FormAlert>

      <Stack spacing={2}>
        <TextField
          id="login-email"
          name="email"
          label="Correo electrónico"
          type="email"
          value={form.email}
          onChange={updateField('email')}
          autoComplete="email"
          autoFocus
          required
          fullWidth
          error={Boolean(errors.email)}
          helperText={errors.email}
        />

        <PasswordField
          id="login-password"
          label="Contraseña"
          value={form.password}
          onChange={updateField('password')}
          autoComplete="current-password"
          error={Boolean(errors.password)}
          helperText={errors.password}
        />

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? 'Entrando…' : 'Iniciar sesión'}
        </Button>
      </Stack>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5, textAlign: 'center' }}>
        ¿Aún no tienes cuenta?{' '}
        <Link
          component="button"
          type="button"
          onClick={onShowRegister}
          sx={{ fontWeight: 700, verticalAlign: 'baseline' }}
        >
          Crear una cuenta
        </Link>
      </Typography>
    </Box>
  );
}
