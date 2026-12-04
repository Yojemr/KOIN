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
import { DEFAULT_CURRENCY } from '../auth.constants.js';
import { validateRegisterForm } from '../auth.validation.js';
import { BaseBudgetField } from './BaseBudgetField.jsx';
import { CurrencyField } from './CurrencyField.jsx';
import { FormAlert } from './FormAlert.jsx';
import { PasswordField } from './PasswordField.jsx';

const EMPTY_FORM = {
  name: '',
  email: '',
  currency: DEFAULT_CURRENCY,
  baseBudget: '',
  password: '',
  passwordConfirm: '',
};

export function RegisterForm({ onShowLogin }) {
  const { register, pending, error, clearError } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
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
    const result = validateRegisterForm(form);
    setErrors(result.errors);
    if (!result.valid) return;
    await register(result.values);
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <FormAlert onClose={clearError}>{error}</FormAlert>

      <Stack spacing={2}>
        <TextField
          id="register-name"
          name="name"
          label="Nombre"
          value={form.name}
          onChange={updateField('name')}
          autoComplete="name"
          autoFocus
          required
          fullWidth
          error={Boolean(errors.name)}
          helperText={errors.name}
        />

        <TextField
          id="register-email"
          name="email"
          label="Correo electrónico"
          type="email"
          value={form.email}
          onChange={updateField('email')}
          autoComplete="email"
          required
          fullWidth
          error={Boolean(errors.email)}
          helperText={errors.email}
        />

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 0.8fr) minmax(0, 1.2fr)' },
          }}
        >
          <CurrencyField
            id="register-currency"
            value={form.currency}
            onChange={(value) => {
              setForm((current) => ({ ...current, currency: value }));
              setErrors((current) => {
                if (!current.currency) return current;
                const next = { ...current };
                delete next.currency;
                return next;
              });
              clearError();
            }}
            error={Boolean(errors.currency)}
            helperText={errors.currency ?? 'ISO 4217, ej. COP.'}
            disabled={pending}
          />

          <BaseBudgetField
            id="register-base-budget"
            value={form.baseBudget}
            onChange={(value) => {
              setForm((current) => ({ ...current, baseBudget: value }));
              setErrors((current) => {
                if (!current.baseBudget) return current;
                const next = { ...current };
                delete next.baseBudget;
                return next;
              });
              clearError();
            }}
            error={Boolean(errors.baseBudget)}
            helperText={errors.baseBudget ?? 'Opcional. Hasta 4 decimales.'}
            disabled={pending}
          />
        </Box>

        <PasswordField
          id="register-password"
          label="Contraseña"
          value={form.password}
          onChange={updateField('password')}
          autoComplete="new-password"
          error={Boolean(errors.password)}
          helperText={errors.password ?? 'Mínimo 8 caracteres.'}
          disabled={pending}
        />

        <PasswordField
          id="register-password-confirm"
          label="Repite la contraseña"
          value={form.passwordConfirm}
          onChange={updateField('passwordConfirm')}
          autoComplete="new-password"
          error={Boolean(errors.passwordConfirm)}
          helperText={errors.passwordConfirm}
          disabled={pending}
        />

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={pending}
          aria-busy={pending}
        >
          {pending ? 'Creando cuenta…' : 'Crear cuenta'}
        </Button>
      </Stack>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2.5, textAlign: 'center' }}>
        ¿Ya tienes cuenta?{' '}
        <Link
          component="button"
          type="button"
          onClick={onShowLogin}
          sx={{ fontWeight: 700, verticalAlign: 'baseline' }}
        >
          Iniciar sesión
        </Link>
      </Typography>
    </Box>
  );
}
