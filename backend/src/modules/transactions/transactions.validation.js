import {
  FieldErrors,
  parseDecimalString,
  parseEnum,
  parseIsoDate,
  parseObject,
  parsePositiveInteger,
  parseText,
  parseUuid,
  rejectUnknownFields,
} from '../../validation.js';

export const TRANSACTION_TYPES = ['INCOME', 'EXPENSE'];
const TRANSACTION_FIELDS = ['type', 'amount', 'description', 'date', 'categoryId'];
const FILTER_FIELDS = ['from', 'to', 'type', 'categoryId', 'q', 'page', 'limit'];
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

function optionalText(raw, { field, label, max, errors }) {
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return undefined;
  }

  return parseText(raw, { field, label, max, errors, required: false });
}

function optionalEnum(raw, values, { field, label, errors }) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  return parseEnum(raw, values, { field, label, errors });
}

function optionalUuid(raw, { field, label, errors }) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  return parseUuid(raw, { field, label, errors });
}

function optionalDate(raw, { field, label, errors }) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  return parseIsoDate(raw, { field, label, errors });
}

export function validateCreateTransaction(body) {
  const errors = new FieldErrors();
  const object = parseObject(body, { errors });
  if (object === undefined) errors.throwIfAny();

  rejectUnknownFields(object, TRANSACTION_FIELDS, errors);

  const type = parseEnum(object.type, TRANSACTION_TYPES, {
    field: 'type',
    label: 'El tipo',
    errors,
  });
  const amount = parseDecimalString(object.amount, {
    field: 'amount',
    label: 'El importe',
    errors,
  });
  const description = parseText(object.description, {
    field: 'description',
    label: 'La descripción',
    errors,
    max: 300,
  });
  const date = parseIsoDate(object.date, {
    field: 'date',
    label: 'La fecha',
    errors,
  });
  const categoryId = parseUuid(object.categoryId, {
    field: 'categoryId',
    label: 'La categoría',
    errors,
  });

  errors.throwIfAny();

  return { type, amount, description, date, categoryId };
}

export function validateUpdateTransaction(body) {
  const errors = new FieldErrors();
  const object = parseObject(body, { errors });
  if (object === undefined) errors.throwIfAny();

  rejectUnknownFields(object, TRANSACTION_FIELDS, errors);

  if (Object.keys(object).length === 0) {
    errors.add('body', 'Debes enviar al menos un campo para actualizar.');
    errors.throwIfAny();
  }

  const data = {};

  if ('type' in object) {
    data.type = parseEnum(object.type, TRANSACTION_TYPES, {
      field: 'type',
      label: 'El tipo',
      errors,
    });
  }

  if ('amount' in object) {
    data.amount = parseDecimalString(object.amount, {
      field: 'amount',
      label: 'El importe',
      errors,
    });
  }

  if ('description' in object) {
    data.description = parseText(object.description, {
      field: 'description',
      label: 'La descripción',
      errors,
      max: 300,
    });
  }

  if ('date' in object) {
    data.date = parseIsoDate(object.date, {
      field: 'date',
      label: 'La fecha',
      errors,
    });
  }

  if ('categoryId' in object) {
    data.categoryId = parseUuid(object.categoryId, {
      field: 'categoryId',
      label: 'La categoría',
      errors,
    });
  }

  errors.throwIfAny();

  return data;
}

export function validateTransactionFilters(query) {
  const errors = new FieldErrors();
  const object = parseObject(query, {
    field: 'query',
    label: 'La consulta',
    errors,
  });
  if (object === undefined) errors.throwIfAny();

  rejectUnknownFields(object, FILTER_FIELDS, errors);

  const from = optionalDate(object.from, {
    field: 'from',
    label: 'La fecha inicial',
    errors,
  });
  const to = optionalDate(object.to, {
    field: 'to',
    label: 'La fecha final',
    errors,
  });

  if (from !== undefined && to !== undefined && from.iso > to.iso) {
    errors.add('from', 'La fecha inicial no puede ser posterior a la fecha final.');
  }

  const type = optionalEnum(object.type, TRANSACTION_TYPES, {
    field: 'type',
    label: 'El tipo',
    errors,
  });
  const categoryId = optionalUuid(object.categoryId, {
    field: 'categoryId',
    label: 'La categoría',
    errors,
  });
  const q = optionalText(object.q, {
    field: 'q',
    label: 'La búsqueda',
    max: 100,
    errors,
  });
  const page = parsePositiveInteger(object.page, {
    field: 'page',
    label: 'La página',
    errors,
    defaultValue: 1,
  });
  const limit = parsePositiveInteger(object.limit, {
    field: 'limit',
    label: 'El límite',
    errors,
    defaultValue: DEFAULT_PAGE_SIZE,
    max: MAX_PAGE_SIZE,
  });

  errors.throwIfAny();

  return { from, to, type, categoryId, q, page, limit };
}

export function validateTransactionId(raw) {
  const errors = new FieldErrors();
  const id = parseUuid(raw, {
    field: 'id',
    label: 'El identificador',
    errors,
  });
  errors.throwIfAny();
  return id;
}
