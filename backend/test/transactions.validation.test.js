import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpError } from '../src/http-errors.js';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  TRANSACTION_TYPES,
  validateCreateTransaction,
  validateTransactionFilters,
  validateTransactionId,
  validateUpdateTransaction,
} from '../src/modules/transactions/transactions.validation.js';

const CATEGORY_ID = 'f85e154b-641c-4bcd-81dc-ee45dd91a4de';
const OTHER_CATEGORY_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

function expectValidationError(run, field) {
  assert.throws(
    run,
    (error) => {
      assert.ok(error instanceof HttpError);
      assert.equal(error.status, 422);
      assert.equal(error.code, 'VALIDATION_ERROR');
      assert.ok(Array.isArray(error.details));
      assert.ok(error.details.length > 0);
      if (field) {
        assert.ok(
          error.details.some((detail) => detail.field === field),
          `Se esperaba un detalle para "${field}".`,
        );
      }
      return true;
    },
  );
}

function validPayload(overrides = {}) {
  return {
    type: 'EXPENSE',
    amount: '35000.00',
    description: 'Mercado',
    date: '2026-12-03',
    categoryId: CATEGORY_ID,
    ...overrides,
  };
}

test('validación para crear transacciones', async (t) => {
  await t.test('acepta un movimiento completo', () => {
    const result = validateCreateTransaction(validPayload());
    assert.equal(result.type, 'EXPENSE');
    assert.equal(result.amount, '35000.00');
    assert.equal(result.description, 'Mercado');
    assert.equal(result.date.iso, '2026-12-03');
    assert.ok(result.date.date instanceof Date);
    assert.equal(result.categoryId, CATEGORY_ID);
  });

  await t.test('acepta un ingreso', () => {
    const result = validateCreateTransaction(validPayload({
      type: 'INCOME',
      amount: '1500000',
      description: 'Salario',
    }));
    assert.equal(result.type, 'INCOME');
    assert.equal(result.amount, '1500000');
  });

  await t.test('normaliza espacios y mayúsculas del UUID', () => {
    const result = validateCreateTransaction(validPayload({
      description: '  Mercado del barrio  ',
      categoryId: CATEGORY_ID.toUpperCase(),
    }));
    assert.equal(result.description, 'Mercado del barrio');
    assert.equal(result.categoryId, CATEGORY_ID);
  });

  await t.test('acepta los formatos de importe válidos', () => {
    for (const amount of ['0.0001', '1', '1.5', '999999999999999.9999', ' 12.30 ']) {
      const result = validateCreateTransaction(validPayload({ amount }));
      assert.equal(result.amount, amount.trim());
    }
  });

  await t.test('acepta los tipos permitidos', () => {
    for (const type of TRANSACTION_TYPES) {
      assert.equal(validateCreateTransaction(validPayload({ type })).type, type);
    }
  });

  const requiredFields = ['type', 'amount', 'description', 'date', 'categoryId'];
  for (const field of requiredFields) {
    await t.test(`exige el campo ${field}`, () => {
      const payload = validPayload();
      delete payload[field];
      expectValidationError(() => validateCreateTransaction(payload), field);
    });

    await t.test(`rechaza ${field} nulo`, () => {
      expectValidationError(
        () => validateCreateTransaction(validPayload({ [field]: null })),
        field,
      );
    });
  }

  await t.test('informa todos los campos obligatorios a la vez', () => {
    try {
      validateCreateTransaction({});
      assert.fail('Debió lanzar un error.');
    } catch (error) {
      assert.equal(error.status, 422);
      assert.deepEqual(
        error.details.map((detail) => detail.field).sort(),
        [...requiredFields].sort(),
      );
    }
  });

  const invalidCases = [
    ['tipo desconocido', { type: 'TRANSFER' }],
    ['tipo en minúsculas', { type: 'expense' }],
    ['importe numérico', { amount: 35000 }],
    ['importe negativo', { amount: '-1' }],
    ['importe cero', { amount: '0' }],
    ['importe con más de cuatro decimales', { amount: '1.23456' }],
    ['importe con coma', { amount: '1,5' }],
    ['descripción vacía', { description: '' }],
    ['descripción con espacios', { description: '   ' }],
    ['descripción demasiado larga', { description: 'x'.repeat(301) }],
    ['descripción con salto de línea', { description: 'linea\nnueva' }],
    ['fecha inválida', { date: '2026-02-30' }],
    ['día inexistente en año no bisiesto', { date: '2026-02-29' }],
    ['fecha con hora', { date: '2026-12-03T10:00:00Z' }],
    ['categoría inválida', { categoryId: 'no-es-uuid' }],
  ];

  for (const [name, override] of invalidCases) {
    await t.test(`rechaza ${name}`, () => {
      const field = Object.keys(override)[0];
      expectValidationError(
        () => validateCreateTransaction(validPayload(override)),
        field,
      );
    });
  }

  await t.test('rechaza campos desconocidos', () => {
    expectValidationError(
      () => validateCreateTransaction(validPayload({ userId: 'otro' })),
      'userId',
    );
  });

  await t.test('rechaza varios campos desconocidos', () => {
    try {
      validateCreateTransaction(validPayload({ userId: 'x', createdAt: 'ayer' }));
      assert.fail('Debió lanzar un error.');
    } catch (error) {
      assert.deepEqual(error.details.map((detail) => detail.field).sort(), ['createdAt', 'userId']);
    }
  });

  for (const [name, body] of [
    ['nulo', null],
    ['arreglo', []],
    ['texto', 'texto'],
    ['número', 10],
    ['booleano', true],
    ['indefinido', undefined],
  ]) {
    await t.test(`rechaza un cuerpo ${name}`, () => {
      expectValidationError(() => validateCreateTransaction(body), 'body');
    });
  }

  await t.test('acepta una descripción de 300 caracteres', () => {
    const description = 'á'.repeat(300);
    assert.equal(validateCreateTransaction(validPayload({ description })).description, description);
  });

  await t.test('acepta emojis en la descripción', () => {
    assert.equal(
      validateCreateTransaction(validPayload({ description: 'Café ☕ y pan 🥐' })).description,
      'Café ☕ y pan 🥐',
    );
  });
});

test('validación para actualizar transacciones', async (t) => {
  const updates = [
    ['tipo', { type: 'INCOME' }, 'type', 'INCOME'],
    ['importe', { amount: '12.3456' }, 'amount', '12.3456'],
    ['descripción', { description: '  Nuevo nombre  ' }, 'description', 'Nuevo nombre'],
    ['fecha', { date: '2027-01-01' }, 'date', '2027-01-01'],
    ['categoría', { categoryId: OTHER_CATEGORY_ID }, 'categoryId', OTHER_CATEGORY_ID],
  ];

  for (const [name, body, field, expected] of updates) {
    await t.test(`actualiza ${name}`, () => {
      const result = validateUpdateTransaction(body);
      assert.deepEqual(Object.keys(result), [field]);
      if (result[field] instanceof Object && result[field].iso) {
        assert.equal(result[field].iso, expected);
      } else {
        assert.equal(result[field], expected);
      }
    });
  }

  await t.test('acepta varios cambios a la vez', () => {
    const result = validateUpdateTransaction(validPayload());
    assert.equal(result.type, 'EXPENSE');
    assert.equal(result.amount, '35000.00');
    assert.equal(result.description, 'Mercado');
    assert.equal(result.date.iso, '2026-12-03');
    assert.equal(result.categoryId, CATEGORY_ID);
  });

  await t.test('rechaza un cuerpo vacío', () => {
    expectValidationError(() => validateUpdateTransaction({}), 'body');
  });

  await t.test('rechaza un cuerpo nulo', () => {
    expectValidationError(() => validateUpdateTransaction(null), 'body');
  });

  await t.test('rechaza un cuerpo tipo arreglo', () => {
    expectValidationError(() => validateUpdateTransaction([]), 'body');
  });

  await t.test('rechaza campos desconocidos', () => {
    expectValidationError(
      () => validateUpdateTransaction({ id: CATEGORY_ID }),
      'id',
    );
  });

  const invalidUpdates = [
    ['tipo', { type: 'INVALID' }],
    ['importe', { amount: 10 }],
    ['importe cero', { amount: '0' }],
    ['importe negativo', { amount: '-5' }],
    ['importe con demasiados decimales', { amount: '1.00001' }],
    ['descripción vacía', { description: '' }],
    ['descripción larga', { description: 'x'.repeat(301) }],
    ['fecha inválida', { date: '2026-13-01' }],
    ['día inexistente en noviembre', { date: '2026-11-31' }],
    ['fecha nula', { date: null }],
    ['categoría inválida', { categoryId: 'abc' }],
    ['categoría nula', { categoryId: null }],
    ['tipo nulo', { type: null }],
  ];

  for (const [name, body] of invalidUpdates) {
    await t.test(`rechaza actualización con ${name}`, () => {
      const field = Object.keys(body)[0];
      expectValidationError(() => validateUpdateTransaction(body), field);
    });
  }
});

test('validación de filtros de transacciones', async (t) => {
  await t.test('usa los valores predeterminados', () => {
    const filters = validateTransactionFilters({});
    assert.equal(filters.page, 1);
    assert.equal(filters.limit, DEFAULT_PAGE_SIZE);
    assert.equal(filters.from, undefined);
    assert.equal(filters.to, undefined);
    assert.equal(filters.type, undefined);
    assert.equal(filters.categoryId, undefined);
    assert.equal(filters.q, undefined);
  });

  await t.test('acepta todos los filtros combinados', () => {
    const filters = validateTransactionFilters({
      from: '2026-12-01',
      to: '2026-12-31',
      type: 'EXPENSE',
      categoryId: CATEGORY_ID,
      q: 'mercado',
      page: '2',
      limit: '25',
    });

    assert.equal(filters.from.iso, '2026-12-01');
    assert.equal(filters.to.iso, '2026-12-31');
    assert.equal(filters.type, 'EXPENSE');
    assert.equal(filters.categoryId, CATEGORY_ID);
    assert.equal(filters.q, 'mercado');
    assert.equal(filters.page, 2);
    assert.equal(filters.limit, 25);
  });

  await t.test('acepta cada filtro por separado', () => {
    assert.equal(validateTransactionFilters({ type: 'INCOME' }).type, 'INCOME');
    assert.equal(
      validateTransactionFilters({ categoryId: CATEGORY_ID.toUpperCase() }).categoryId,
      CATEGORY_ID,
    );
    assert.equal(validateTransactionFilters({ q: '  salario  ' }).q, 'salario');
    assert.equal(validateTransactionFilters({ from: '2026-01-01' }).from.iso, '2026-01-01');
    assert.equal(validateTransactionFilters({ to: '2026-12-31' }).to.iso, '2026-12-31');
  });

  await t.test('ignora filtros vacíos', () => {
    const filters = validateTransactionFilters({
      from: '',
      to: '',
      type: '',
      categoryId: '',
      q: '   ',
      page: '',
      limit: '',
    });
    assert.equal(filters.from, undefined);
    assert.equal(filters.to, undefined);
    assert.equal(filters.type, undefined);
    assert.equal(filters.categoryId, undefined);
    assert.equal(filters.q, undefined);
    assert.equal(filters.page, 1);
    assert.equal(filters.limit, DEFAULT_PAGE_SIZE);
  });

  await t.test('acepta fechas iguales', () => {
    const filters = validateTransactionFilters({ from: '2026-12-03', to: '2026-12-03' });
    assert.equal(filters.from.iso, filters.to.iso);
  });

  await t.test('acepta el límite máximo', () => {
    assert.equal(validateTransactionFilters({ limit: String(MAX_PAGE_SIZE) }).limit, MAX_PAGE_SIZE);
  });

  const invalidFilterCases = [
    ['fecha inicial inválida', { from: '2026-02-30' }, 'from'],
    ['fecha final inexistente', { to: '2026-11-31' }, 'to'],
    ['fecha final inválida', { to: 'ayer' }, 'to'],
    ['rango invertido', { from: '2026-12-31', to: '2026-12-01' }, 'from'],
    ['tipo inválido', { type: 'TRANSFER' }, 'type'],
    ['tipo en minúsculas', { type: 'expense' }, 'type'],
    ['categoría inválida', { categoryId: '123' }, 'categoryId'],
    ['búsqueda demasiado larga', { q: 'x'.repeat(101) }, 'q'],
    ['búsqueda con salto de línea', { q: 'a\nb' }, 'q'],
    ['página cero', { page: '0' }, 'page'],
    ['página negativa', { page: '-1' }, 'page'],
    ['página decimal', { page: '1.5' }, 'page'],
    ['página no numérica', { page: 'abc' }, 'page'],
    ['límite cero', { limit: '0' }, 'limit'],
    ['límite superior', { limit: '101' }, 'limit'],
    ['límite decimal', { limit: '2.5' }, 'limit'],
    ['parámetro desconocido', { sort: 'amount' }, 'sort'],
    ['parámetro repetido', { type: ['INCOME', 'EXPENSE'] }, 'type'],
    ['fecha repetida', { from: ['2026-01-01', '2026-01-02'] }, 'from'],
  ];

  for (const [name, query, field] of invalidFilterCases) {
    await t.test(`rechaza ${name}`, () => {
      expectValidationError(() => validateTransactionFilters(query), field);
    });
  }

  await t.test('rechaza una consulta que no sea objeto', () => {
    for (const query of [null, [], 'from=2026-01-01', 3]) {
      expectValidationError(() => validateTransactionFilters(query), 'query');
    }
  });

  await t.test('acumula varios errores de filtros', () => {
    try {
      validateTransactionFilters({ type: 'X', limit: '500', page: '0' });
      assert.fail('Debió lanzar un error.');
    } catch (error) {
      assert.deepEqual(
        error.details.map((detail) => detail.field).sort(),
        ['limit', 'page', 'type'],
      );
    }
  });
});

test('validación del identificador de transacción', async (t) => {
  await t.test('acepta un UUID válido', () => {
    assert.equal(validateTransactionId(CATEGORY_ID), CATEGORY_ID);
  });

  await t.test('normaliza a minúsculas', () => {
    assert.equal(validateTransactionId(CATEGORY_ID.toUpperCase()), CATEGORY_ID);
  });

  for (const [name, id] of [
    ['nulo', null],
    ['indefinido', undefined],
    ['vacío', ''],
    ['sin formato', 'abc'],
    ['arreglo', [CATEGORY_ID]],
    ['número', 42],
  ]) {
    await t.test(`rechaza identificador ${name}`, () => {
      expectValidationError(() => validateTransactionId(id), 'id');
    });
  }
});

test('constantes de transacciones', () => {
  assert.deepEqual(TRANSACTION_TYPES, ['INCOME', 'EXPENSE']);
  assert.equal(DEFAULT_PAGE_SIZE, 20);
  assert.equal(MAX_PAGE_SIZE, 100);
});
