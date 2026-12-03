import {
  FieldErrors,
  parseDecimalString,
  parseObject,
  parseText,
  rejectUnknownFields,
} from '../../validation.js';

const REGISTER_FIELDS = ['email', 'name', 'password', 'currency', 'baseBudget'];
const LOGIN_FIELDS = ['email', 'password'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function parseEmail(raw, errors) {
  if (raw === undefined || raw === null) {
    errors.add('email', 'El correo es obligatorio.');
    return undefined;
  }

  if (typeof raw !== 'string') {
    errors.add('email', 'El correo debe ser texto.');
    return undefined;
  }

  const value = raw.trim().toLowerCase();

  if (value.length === 0) {
    errors.add('email', 'El correo es obligatorio.');
    return undefined;
  }

  if (value.length > 254 || !EMAIL_PATTERN.test(value)) {
    errors.add('email', 'El correo no tiene un formato válido.');
    return undefined;
  }

  return value;
}

function parsePassword(raw, errors) {
  if (raw === undefined || raw === null) {
    errors.add('password', 'La contraseña es obligatoria.');
    return undefined;
  }

  if (typeof raw !== 'string') {
    errors.add('password', 'La contraseña debe ser texto.');
    return undefined;
  }

  if (raw.length < 8) {
    errors.add('password', 'La contraseña debe tener al menos 8 caracteres.');
    return undefined;
  }

  if (raw.length > 128) {
    errors.add('password', 'La contraseña no puede superar los 128 caracteres.');
    return undefined;
  }

  if (raw.trim().length === 0) {
    errors.add('password', 'La contraseña no puede estar formada solo por espacios.');
    return undefined;
  }

  return raw;
}

export function validateRegister(body) {
  const errors = new FieldErrors();
  const object = parseObject(body, { errors });
  if (object === undefined) errors.throwIfAny();

  rejectUnknownFields(object, REGISTER_FIELDS, errors);

  const email = parseEmail(object.email, errors);
  const password = parsePassword(object.password, errors);
  const name = parseText(object.name, {
    field: 'name',
    label: 'El nombre',
    errors,
    max: 100,
  });

  let currency;
  if (object.currency === undefined || object.currency === null) {
    errors.add('currency', 'La moneda es obligatoria.');
  } else if (typeof object.currency !== 'string' || !/^[A-Za-z]{3}$/.test(object.currency.trim())) {
    errors.add('currency', 'La moneda debe ser un código ISO 4217 de tres letras.');
  } else {
    currency = object.currency.trim().toUpperCase();
  }

  let baseBudget = null;
  if (object.baseBudget !== undefined && object.baseBudget !== null) {
    baseBudget = parseDecimalString(object.baseBudget, {
      field: 'baseBudget',
      label: 'El presupuesto base',
      errors,
      allowZero: true,
    });
  }

  errors.throwIfAny();

  return { email, password, name, currency, baseBudget };
}

function parseLoginPassword(raw, errors) {
  if (raw === undefined || raw === null || raw === '') {
    errors.add('password', 'La contraseña es obligatoria.');
    return undefined;
  }

  if (typeof raw !== 'string') {
    errors.add('password', 'La contraseña debe ser texto.');
    return undefined;
  }

  if (raw.length > 128) {
    errors.add('password', 'La contraseña no puede superar los 128 caracteres.');
    return undefined;
  }

  return raw;
}

export function validateLogin(body) {
  const errors = new FieldErrors();
  const object = parseObject(body, { errors });
  if (object === undefined) errors.throwIfAny();

  rejectUnknownFields(object, LOGIN_FIELDS, errors);

  const email = parseEmail(object.email, errors);
  const password = parseLoginPassword(object.password, errors);

  errors.throwIfAny();
  return { email, password };
}
