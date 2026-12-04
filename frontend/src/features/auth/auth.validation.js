/**
 * Validaciones de formulario del módulo de autenticación.
 *
 * Repiten las reglas del backend (`backend/src/modules/auth/auth.validation.js`
 * y `backend/src/validation.js`) para dar respuesta inmediata al usuario. El
 * servidor sigue siendo la fuente de verdad y vuelve a validar todo.
 *
 * Cada validador devuelve `{ values, errors, valid }`, donde `values` contiene
 * los datos normalizados que se envían a la API y `errors` un objeto
 * `campo -> mensaje`.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;
const CURRENCY_PATTERN = /^[A-Za-z]{3}$/;
const DECIMAL_PATTERN = /^(0|[1-9]\d{0,14})(\.\d{1,4})?$/;

function asText(value) {
  return typeof value === 'string' ? value : '';
}

function normalizeEmail(value) {
  return asText(value).trim().toLowerCase();
}

function normalizeName(value) {
  return asText(value).trim();
}

function normalizeCurrency(value) {
  return asText(value).trim().toUpperCase();
}

function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

function validateEmailField(raw, errors) {
  const value = normalizeEmail(raw);

  if (value.length === 0) {
    errors.email = 'El correo es obligatorio.';
    return value;
  }

  if (value.length > 254 || !EMAIL_PATTERN.test(value)) {
    errors.email = 'El correo no tiene un formato válido.';
  }

  return value;
}

function validateNameField(raw, errors) {
  const value = normalizeName(raw);

  if (value.length === 0) {
    errors.name = 'El nombre es obligatorio.';
  } else if (value.length > 100) {
    errors.name = 'El nombre no puede superar los 100 caracteres.';
  } else if (CONTROL_CHARACTERS.test(value)) {
    errors.name = 'El nombre contiene caracteres no permitidos.';
  }

  return value;
}

function validatePasswordField(raw, errors) {
  const value = asText(raw);

  if (value.length === 0) {
    errors.password = 'La contraseña es obligatoria.';
  } else if (value.length < 8) {
    errors.password = 'La contraseña debe tener al menos 8 caracteres.';
  } else if (value.length > 128) {
    errors.password = 'La contraseña no puede superar los 128 caracteres.';
  } else if (value.trim().length === 0) {
    errors.password = 'La contraseña no puede estar formada solo por espacios.';
  }

  return value;
}

function validateLoginPasswordField(raw, errors) {
  const value = asText(raw);

  if (value.length === 0) {
    errors.password = 'La contraseña es obligatoria.';
  } else if (value.length > 128) {
    errors.password = 'La contraseña no puede superar los 128 caracteres.';
  }

  return value;
}

function validateCurrencyField(raw, errors) {
  const value = normalizeCurrency(raw);

  if (!CURRENCY_PATTERN.test(value)) {
    errors.currency = 'La moneda debe ser un código ISO 4217 de tres letras.';
  }

  return value;
}

/**
 * `baseBudget` es opcional: vacío significa "sin presupuesto base".
 * Se mantiene como cadena decimal para no perder precisión.
 */
function validateBaseBudgetField(raw, errors) {
  const value = asText(raw).trim();

  if (value.length === 0) return null;

  if (!DECIMAL_PATTERN.test(value)) {
    errors.baseBudget = 'Usa un decimal mayor o igual que cero, con hasta 4 decimales.';
    return value;
  }

  return value;
}

export function validateLoginForm(form = {}) {
  const errors = {};
  const email = validateEmailField(form.email, errors);
  const password = validateLoginPasswordField(form.password, errors);

  return { values: { email, password }, errors, valid: !hasErrors(errors) };
}

export function validateRegisterForm(form = {}) {
  const errors = {};
  const name = validateNameField(form.name, errors);
  const email = validateEmailField(form.email, errors);
  const currency = validateCurrencyField(form.currency, errors);
  const baseBudget = validateBaseBudgetField(form.baseBudget, errors);
  const password = validatePasswordField(form.password, errors);

  if (asText(form.passwordConfirm) !== password) {
    errors.passwordConfirm = 'Las contraseñas no coinciden.';
  }

  return {
    values: { name, email, password, currency, baseBudget },
    errors,
    valid: !hasErrors(errors),
  };
}

export function validateProfileForm(form = {}) {
  const errors = {};
  const name = validateNameField(form.name, errors);
  const currency = validateCurrencyField(form.currency, errors);
  const baseBudget = validateBaseBudgetField(form.baseBudget, errors);

  return { values: { name, currency, baseBudget }, errors, valid: !hasErrors(errors) };
}
