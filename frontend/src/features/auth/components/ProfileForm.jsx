import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import { DEFAULT_CURRENCY } from '../auth.constants.js';
import { validateProfileForm } from '../auth.validation.js';
import { BaseBudgetField } from './BaseBudgetField.jsx';
import { CurrencyField } from './CurrencyField.jsx';
export function ProfileForm() {
  const { user, updateProfile, pending, clearError, clearNotice } = useAuth();
  const initial = useMemo(() => ({ name: user?.name ?? '', currency: user?.currency ?? DEFAULT_CURRENCY, baseBudget: user?.baseBudget ?? '' }), [user?.name, user?.currency, user?.baseBudget]);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  useEffect(() => { setForm(initial); }, [initial]);
  const normalizedBudget = form.baseBudget.trim() === '' ? null : form.baseBudget.trim();
  const dirty = form.name.trim() !== (user?.name ?? '') || form.currency.trim().toUpperCase() !== (user?.currency ?? '') || normalizedBudget !== (user?.baseBudget ?? null);
  function updateField(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) => { if (!current[field]) return current; const next = { ...current }; delete next[field]; return next; });
      clearError(); clearNotice();
    };
  }
  function updateCurrency(value) {
    setForm((current) => ({ ...current, currency: value }));
    setErrors((current) => { if (!current.currency) return current; const next = { ...current }; delete next.currency; return next; });
    clearError(); clearNotice();
  }
  async function handleSubmit(event) {
    event.preventDefault();
    const result = validateProfileForm(form); setErrors(result.errors);
    if (result.valid && dirty) await updateProfile(result.values);
  }
  function handleReset() { setForm(initial); setErrors({}); clearError(); clearNotice(); }
  return <form className="profile-form" onSubmit={handleSubmit} noValidate>
    <label className={`field-control ${errors.name ? 'has-error' : ''}`} htmlFor="profile-name"><span>Nombre</span><input id="profile-name" name="name" value={form.name} onChange={updateField('name')} autoComplete="name" required disabled={pending} aria-invalid={Boolean(errors.name)} />{errors.name && <small>{errors.name}</small>}</label>
    <div className="auth-two-column"><div><CurrencyField id="profile-currency" value={form.currency} onChange={updateCurrency} error={Boolean(errors.currency)} helperText={errors.currency ?? 'Cambiarla con importes registrados requiere confirmación.'} disabled={pending} /></div><div><BaseBudgetField id="profile-base-budget" value={form.baseBudget} onChange={updateField('baseBudget')} error={Boolean(errors.baseBudget)} helperText={errors.baseBudget ?? 'Déjalo vacío para no definir un presupuesto base.'} disabled={pending} /></div></div>
    <div className="profile-form-actions"><button type="button" className="btn btn-ghost" onClick={handleReset} disabled={pending || !dirty}>Descartar cambios</button><button type="submit" className="btn btn-primary" disabled={pending || !dirty} aria-busy={pending}>{pending ? 'Guardando…' : 'Guardar cambios'}</button></div>
  </form>;
}
