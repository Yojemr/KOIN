import {
  FieldErrors, parseDecimalString, parseObject, parseUuid, rejectUnknownFields,
} from '../../validation.js';
const MONTH = /^(\d{4})-(\d{2})$/;
function parseMonth(value, field, errors, required = true) {
  if (value === undefined || value === null || value === '') {
    if (required) errors.add(field, 'El mes es obligatorio y debe usar YYYY-MM.');
    return undefined;
  }
  const match = typeof value === 'string' && MONTH.exec(value.trim());
  if (!match) {
    errors.add(field, 'El mes debe usar el formato YYYY-MM.');
    return undefined;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12) {
    errors.add(field, 'El mes debe estar entre 1900-01 y 2100-12.');
    return undefined;
  }
  return { text: `${match[1]}-${match[2]}`, date: new Date(Date.UTC(year, month - 1, 1)) };
}
function validateInput(body, partial) {
  const errors = new FieldErrors();
  const object = parseObject(body, { errors });
  if (object === undefined) errors.throwIfAny();
  rejectUnknownFields(object, ['categoryId', 'month', 'amountLimit'], errors);
  if (partial && Object.keys(object).length === 0) errors.add('body', 'Envía al menos un campo.');
  const result = {};
  if (!partial || 'categoryId' in object) {
    result.categoryId = parseUuid(object.categoryId, { field: 'categoryId', label: 'La categoría', errors });
  }
  if (!partial || 'month' in object) result.month = parseMonth(object.month, 'month', errors);
  if (!partial || 'amountLimit' in object) {
    result.amountLimit = parseDecimalString(object.amountLimit, {
      field: 'amountLimit', label: 'El límite', errors, allowZero: true,
    });
  }
  errors.throwIfAny();
  return result;
}
export function validateCreateBudget(body) { return validateInput(body, false); }
export function validateUpdateBudget(body) { return validateInput(body, true); }
export function validateBudgetMonth(raw) {
  const errors = new FieldErrors();
  const month = parseMonth(raw, 'month', errors, false);
  errors.throwIfAny();
  return month;
}
export function validateBudgetId(raw) {
  const errors = new FieldErrors();
  const id = parseUuid(raw, { field: 'id', label: 'El presupuesto', errors });
  errors.throwIfAny();
  return id;
}
