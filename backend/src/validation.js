import { HttpError } from './http-errors.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export class FieldErrors {
  constructor() {
    this.items = [];
  }

  add(field, message) {
    this.items.push({ field, message });
  }

  get length() {
    return this.items.length;
  }

  throwIfAny() {
    if (this.items.length === 0) return;
    const message = this.items.length === 1
      ? this.items[0].message
      : 'Revisa los datos enviados.';
    throw new HttpError(422, 'VALIDATION_ERROR', message, this.items);
  }
}

export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function rejectUnknownFields(object, allowed, errors) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) {
      errors.add(key, `El campo "${key}" no está permitido.`);
    }
  }
}

export function parseText(raw, {
  field,
  label,
  errors,
  min = 1,
  max = 300,
  required = true,
} = {}) {
  if (raw === undefined || raw === null) {
    if (required) errors.add(field, `${label} es obligatorio.`);
    return undefined;
  }

  if (typeof raw !== 'string') {
    errors.add(field, `${label} debe ser texto.`);
    return undefined;
  }

  const value = raw.trim();

  if (value.length < min) {
    errors.add(field, `${label} es obligatorio.`);
    return undefined;
  }

  if (value.length > max) {
    errors.add(field, `${label} no puede superar los ${max} caracteres.`);
    return undefined;
  }

  if (CONTROL_CHARACTERS.test(value)) {
    errors.add(field, `${label} contiene caracteres no permitidos.`);
    return undefined;
  }

  return value;
}

export function parseEnum(raw, allowedValues, { field, label, errors } = {}) {
  if (raw === undefined || raw === null) {
    errors.add(field, `${label} es obligatorio.`);
    return undefined;
  }

  if (typeof raw !== 'string' || !allowedValues.includes(raw)) {
    errors.add(field, `${label} debe ser uno de: ${allowedValues.join(', ')}.`);
    return undefined;
  }

  return raw;
}

export function parseUuid(raw, { field, label, errors } = {}) {
  if (raw === undefined || raw === null) {
    errors.add(field, `${label} es obligatorio.`);
    return undefined;
  }

  if (typeof raw !== 'string' || !UUID_PATTERN.test(raw)) {
    errors.add(field, `${label} debe ser un UUID válido.`);
    return undefined;
  }

  return raw.toLowerCase();
}

export function parseDecimalString(raw, {
  field,
  label,
  errors,
  allowZero = false,
  maxIntegerDigits = 15,
  maxFractionDigits = 4,
} = {}) {
  if (raw === undefined || raw === null) {
    errors.add(field, `${label} es obligatorio.`);
    return undefined;
  }

  if (typeof raw !== 'string') {
    errors.add(field, `${label} debe enviarse como cadena decimal.`);
    return undefined;
  }

  const value = raw.trim();
  const pattern = new RegExp(
    `^(0|[1-9]\\d{0,${maxIntegerDigits - 1}})(\\.\\d{1,${maxFractionDigits}})?$`,
  );

  if (!pattern.test(value)) {
    errors.add(
      field,
      `${label} debe ser un número decimal${allowZero ? ' mayor o igual que cero' : ' positivo'} con hasta ${maxFractionDigits} decimales.`,
    );
    return undefined;
  }

  if (!allowZero && Number(value) === 0) {
    errors.add(field, `${label} debe ser mayor que cero.`);
    return undefined;
  }

  return value;
}

export function parseIsoDate(raw, {
  field,
  label,
  errors,
  minYear = 1900,
  maxYear = 2100,
} = {}) {
  if (raw === undefined || raw === null) {
    errors.add(field, `${label} es obligatoria.`);
    return undefined;
  }

  if (typeof raw !== 'string') {
    errors.add(field, `${label} debe ser texto con formato YYYY-MM-DD.`);
    return undefined;
  }

  const value = raw.trim();
  const match = DATE_PATTERN.exec(value);

  if (!match) {
    errors.add(field, `${label} debe usar el formato YYYY-MM-DD.`);
    return undefined;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    errors.add(field, `${label} no es una fecha válida.`);
    return undefined;
  }

  if (year < minYear || year > maxYear) {
    errors.add(field, `${label} debe estar entre ${minYear} y ${maxYear}.`);
    return undefined;
  }

  return { iso: value, date };
}

export function parsePositiveInteger(raw, {
  field,
  label,
  errors,
  defaultValue,
  min = 1,
  max = Number.MAX_SAFE_INTEGER,
} = {}) {
  if (raw === undefined || raw === null || raw === '') {
    return defaultValue;
  }

  if (typeof raw !== 'string' || !/^\d+$/.test(raw.trim())) {
    errors.add(field, `${label} debe ser un número entero.`);
    return undefined;
  }

  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < min) {
    errors.add(field, `${label} debe ser mayor o igual que ${min}.`);
    return undefined;
  }

  if (value > max) {
    errors.add(field, `${label} no puede ser mayor que ${max}.`);
    return undefined;
  }

  return value;
}

export function parseObject(raw, { field = 'body', label = 'El cuerpo', errors } = {}) {
  if (!isPlainObject(raw)) {
    errors.add(field, `${label} debe ser un objeto JSON.`);
    return undefined;
  }

  return raw;
}
