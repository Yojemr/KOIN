import { useEffect, useMemo, useState } from 'react';
import { Box, Button, Stack, TextField } from '@mui/material';
import { useAuth } from '../AuthContext.jsx';
import { DEFAULT_CURRENCY } from '../auth.constants.js';
import { validateProfileForm } from '../auth.validation.js';
import { BaseBudgetField } from './BaseBudgetField.jsx';
import { CurrencyField } from './CurrencyField.jsx';

/**
 * Formulario de configuración personal: nombre, moneda y presupuesto base.
 * Solo envía los campos que admite `PATCH /users/me`.
 */
export function ProfileForm() {
  const {
    user,
    updateProfile,
    pending,
    clearError,
    clearNotice,
  } = useAuth();

  const initial = useMemo(() => ({
    name: user?.name ?? '',
    currency: user?.currency ?? DEFAULT_CURRENCY,
    baseBudget: user?.baseBudget ?? '',
  }), [user?.name, user?.currency, user?.baseBudget]);

  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(initial);
  }, [initial]);

  const normalizedBudget = form.baseBudget.trim() === '' ? null : form.baseBudget.trim();
  const dirty = form.name.trim() !== (user?.name ?? '')
    || form.currency.trim().toUpperCase() !== (user?.currency ?? '')
    || normalizedBudget !== (user?.baseBudget ?? null);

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
      clearNotice();
    };
  }

  function updateCurrency(value) {
    setForm((current) => ({ ...current, currency: value }));
    setErrors((current) => {
      if (!current.currency) return current;
      const next = { ...current };
      delete next.currency;
      return next;
    });
    clearError();
    clearNotice();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const result = validateProfileForm(form);
    setErrors(result.errors);
    if (!result.valid || !dirty) return;
    await updateProfile(result.values);
  }

  function handleReset() {
    setForm(initial);
    setErrors({});
    clearError();
    clearNotice();
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={2}>
        <TextField
          id="profile-name"
          name="name"
          label="Nombre"
          value={form.name}
          onChange={updateField('name')}
          autoComplete="name"
          required
          fullWidth
          error={Boolean(errors.name)}
          helperText={errors.name}
          disabled={pending}
        />

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 0.8fr) minmax(0, 1.2fr)' },
          }}
        >
          <CurrencyField
            id="profile-currency"
            value={form.currency}
            onChange={updateCurrency}
            error={Boolean(errors.currency)}
            helperText={errors.currency ?? 'ISO 4217. Cambiarla con importes registrados requiere confirmación.'}
            disabled={pending}
          />

          <BaseBudgetField
            id="profile-base-budget"
            value={form.baseBudget}
            onChange={updateField('baseBudget')}
            error={Boolean(errors.baseBudget)}
            helperText={errors.baseBudget ?? 'Déjalo vacío para no definir un presupuesto base.'}
            disabled={pending}
          />
        </Box>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ justifyContent: 'flex-end' }}
        >
          <Button
            type="button"
            variant="text"
            onClick={handleReset}
            disabled={pending || !dirty}
          >
            Descartar cambios
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={pending || !dirty}
            aria-busy={pending}
          >
            {pending ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
