import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpError } from '../src/http-errors.js';
import {
  FieldErrors,
  isPlainObject,
  parseDecimalString,
  parseEnum,
  parseIsoDate,
  parseObject,
  parsePositiveInteger,
  parseText,
  parseUuid,
  rejectUnknownFields,
} from '../src/validation.js';

function capture(run) {
  const errors = new FieldErrors();
  const value = run(errors);
  return { errors, value };
}

function expectValidationError(errors) {
  assert.ok(errors.length > 0);
  assert.throws(
    () => errors.throwIfAny(),
    (error) => error instanceof HttpError
      && error.status === 422
      && error.code === 'VALIDATION_ERROR'
      && Array.isArray(error.details)
      && error.details.length === errors.length,
  );
}

test('utilidades de validación', async (t) => {
  await t.test('isPlainObject distingue objetos de otros valores', () => {
    assert.equal(isPlainObject({}), true);
    assert.equal(isPlainObject({ a: 1 }), true);
    assert.equal(isPlainObject(Object.create(null)), true);
    assert.equal(isPlainObject([]), false);
    assert.equal(isPlainObject(null), false);
    assert.equal(isPlainObject(undefined), false);
    assert.equal(isPlainObject('texto'), false);
    assert.equal(isPlainObject(42), false);
    assert.equal(isPlainObject(new Date()), true);
  });

  await t.test('FieldErrors acumula detalles y produce HttpError 422', () => {
    const errors = new FieldErrors();
    assert.equal(errors.length, 0);
    errors.throwIfAny();

    errors.add('amount', 'El importe es obligatorio.');
    errors.add('date', 'La fecha es obligatoria.');
    assert.equal(errors.length, 2);
    assert.deepEqual(errors.items, [
      { field: 'amount', message: 'El importe es obligatorio.' },
      { field: 'date', message: 'La fecha es obligatoria.' },
    ]);

    try {
      errors.throwIfAny();
      assert.fail('Debió lanzar un error.');
    } catch (error) {
      assert.equal(error.status, 422);
      assert.equal(error.code, 'VALIDATION_ERROR');
      assert.equal(error.message, 'Revisa los datos enviados.');
      assert.equal(error.details.length, 2);
    }
  });

  await t.test('FieldErrors usa el mensaje directo cuando hay un solo error', () => {
    const errors = new FieldErrors();
    errors.add('amount', 'El importe debe ser mayor que cero.');
    assert.throws(
      () => errors.throwIfAny(),
      (error) => error.message === 'El importe debe ser mayor que cero.'
        && error.details[0].field === 'amount',
    );
  });

  await t.test('rejectUnknownFields acepta los campos permitidos', () => {
    const errors = new FieldErrors();
    rejectUnknownFields({ type: 'INCOME', amount: '1' }, ['type', 'amount'], errors);
    assert.equal(errors.length, 0);
  });

  await t.test('rejectUnknownFields rechaza cada campo desconocido', () => {
    const errors = new FieldErrors();
    rejectUnknownFields({ type: 'INCOME', extra: true, otro: 1 }, ['type'], errors);
    assert.deepEqual(errors.items.map((item) => item.field), ['extra', 'otro']);
    expectValidationError(errors);
  });

  await t.test('parseObject valida el cuerpo', () => {
    for (const value of [undefined, null, [], 'texto', 3, true]) {
      const { errors } = capture((errors) => parseObject(value, { errors }));
      assert.equal(errors.length, 1);
      assert.equal(errors.items[0].field, 'body');
    }

    const { errors, value } = capture((errors) => parseObject({ a: 1 }, { errors }));
    assert.equal(errors.length, 0);
    assert.deepEqual(value, { a: 1 });
  });
});

test('validación de importes decimales', async (t) => {
  const validAmounts = [
    '0.0001',
    '0.1',
    '0.5',
    '0.99',
    '1',
    '1.0',
    '1.0000',
    '10.25',
    '100',
    '1234.5678',
    '999999999999999',
    '999999999999999.9999',
    '35000.00',
    '  42.50  ',
    '900719925474099',
    '1.234',
    '2.0001',
    '777777777777777.0001',
    '0.1234',
    '500000000000000.5',
  ];

  for (const amount of validAmounts) {
    await t.test(`acepta el importe ${JSON.stringify(amount)}`, () => {
      const { errors, value } = capture((errors) => parseDecimalString(amount, {
        field: 'amount',
        label: 'El importe',
        errors,
      }));
      assert.equal(errors.length, 0);
      assert.equal(value, amount.trim());
    });
  }

  const zeroAsAllowed = ['0', '0.0', '0.0000', ' 0 '];
  for (const amount of zeroAsAllowed) {
    await t.test(`acepta cero cuando allowZero está activo: ${JSON.stringify(amount)}`, () => {
      const { errors, value } = capture((errors) => parseDecimalString(amount, {
        field: 'amount',
        label: 'El importe',
        errors,
        allowZero: true,
      }));
      assert.equal(errors.length, 0);
      assert.equal(value, amount.trim());
    });

    await t.test(`rechaza cero cuando allowZero está inactivo: ${JSON.stringify(amount)}`, () => {
      const { errors } = capture((errors) => parseDecimalString(amount, {
        field: 'amount',
        label: 'El importe',
        errors,
      }));
      assert.equal(errors.length, 1);
      assert.match(errors.items[0].message, /mayor que cero/);
    });
  }

  const invalidAmounts = [
    ['número', 10],
    ['nulo', null],
    ['indefinido', undefined],
    ['booleano', true],
    ['arreglo', ['1']],
    ['objeto', { value: '1' }],
    ['texto vacío', ''],
    ['solo espacios', '   '],
    ['negativo', '-1'],
    ['negativo decimal', '-0.5'],
    ['signo positivo', '+1'],
    ['cero negativo', '-0'],
    ['notación científica', '1e3'],
    ['notación científica mayúscula', '1E3'],
    ['coma decimal', '1,5'],
    ['punto inicial', '.5'],
    ['punto final', '1.'],
    ['dos puntos', '1..2'],
    ['ceros a la izquierda', '007'],
    ['cero inicial decimal', '00.5'],
    ['más de cuatro decimales', '1.23456'],
    ['muchos decimales', '0.00001'],
    ['más de quince enteros', '1000000000000000'],
    ['demasiado grande', '9999999999999999'],
    ['letras', 'abc'],
    ['espacios internos', '1 000'],
    ['guion bajo', '1_000'],
    ['hexadecimal', '0x10'],
    ['NaN', 'NaN'],
    ['Infinity', 'Infinity'],
    ['infinito negativo', '-Infinity'],
    ['emoji', '💵'],
    ['fullwidth', '１０'],
    ['salto de línea', '1\n2'],
    ['tabulador', '1\t2'],
  ];

  for (const [name, amount] of invalidAmounts) {
    await t.test(`rechaza importe ${name}`, () => {
      const { errors } = capture((errors) => parseDecimalString(amount, {
        field: 'amount',
        label: 'El importe',
        errors,
      }));
      assert.equal(errors.length, 1);
      assert.equal(errors.items[0].field, 'amount');
      expectValidationError(errors);
    });
  }
});

test('validación de fechas ISO', async (t) => {
  const validDates = [
    ['2026-12-03', '2026-12-03'],
    ['2024-02-29', '2024-02-29'],
    ['2000-02-29', '2000-02-29'],
    ['1900-01-01', '1900-01-01'],
    ['2100-12-31', '2100-12-31'],
    ['2026-01-01', '2026-01-01'],
    ['2026-01-31', '2026-01-31'],
    ['2026-04-30', '2026-04-30'],
    ['2026-06-15', '2026-06-15'],
    ['2026-12-31', '2026-12-31'],
    [' 2026-05-10 ', '2026-05-10'],
    ['2023-03-31', '2023-03-31'],
  ];

  for (const [input, expected] of validDates) {
    await t.test(`acepta la fecha ${input}`, () => {
      const { errors, value } = capture((errors) => parseIsoDate(input, {
        field: 'date',
        label: 'La fecha',
        errors,
      }));
      assert.equal(errors.length, 0);
      assert.equal(value.iso, expected);
      assert.ok(value.date instanceof Date);
      assert.equal(value.date.toISOString().slice(0, 10), expected);
    });
  }

  const invalidDates = [
    ['nula', null],
    ['indefinida', undefined],
    ['número', 20261203],
    ['objeto', {}],
    ['vacía', ''],
    ['solo espacios', '   '],
    ['sin ceros', '2026-1-1'],
    ['mes inválido', '2026-13-01'],
    ['mes cero', '2026-00-10'],
    ['día inválido', '2026-01-32'],
    ['día cero', '2026-01-00'],
    ['29 de febrero no bisiesto', '2023-02-29'],
    ['29 de febrero de 1900', '1900-02-29'],
    ['30 de febrero', '2026-02-30'],
    ['31 de abril', '2026-04-31'],
    ['31 de junio', '2026-06-31'],
    ['formato invertido', '03-12-2026'],
    ['barras', '2026/12/03'],
    ['con hora', '2026-12-03T00:00:00Z'],
    ['con zona horaria', '2026-12-03Z'],
    ['año de dos cifras', '26-12-03'],
    ['año anterior al rango', '1899-12-31'],
    ['año posterior al rango', '2101-01-01'],
    ['texto', 'mañana'],
    ['mes en letras', '2026-dic-03'],
    ['día con letras', '2026-12-0a'],
    ['espacio interno', '2026 12 03'],
  ];

  for (const [name, date] of invalidDates) {
    await t.test(`rechaza fecha ${name}`, () => {
      const { errors } = capture((errors) => parseIsoDate(date, {
        field: 'date',
        label: 'La fecha',
        errors,
      }));
      assert.equal(errors.length, 1);
      assert.equal(errors.items[0].field, 'date');
      expectValidationError(errors);
    });
  }

  await t.test('respeta el rango de años configurado', () => {
    const { errors } = capture((errors) => parseIsoDate('2020-01-01', {
      field: 'date',
      label: 'La fecha',
      errors,
      minYear: 2021,
      maxYear: 2025,
    }));
    assert.equal(errors.length, 1);
    assert.match(errors.items[0].message, /entre 2021 y 2025/);
  });
});

test('validación de texto', async (t) => {
  const validTexts = [
    ['Mercado', 'Mercado'],
    ['  Mercado  ', 'Mercado'],
    ['Café con leche', 'Café con leche'],
    ['Pago de arriendo', 'Pago de arriendo'],
    ['Transporte 🚌', 'Transporte 🚌'],
    ['x'.repeat(300), 'x'.repeat(300)],
    ['Descripción con "comillas"', 'Descripción con "comillas"'],
    ['Ingreso <diciembre>', 'Ingreso <diciembre>'],
  ];

  for (const [input, expected] of validTexts) {
    await t.test(`acepta el texto ${JSON.stringify(input.slice(0, 40))}`, () => {
      const { errors, value } = capture((errors) => parseText(input, {
        field: 'description',
        label: 'La descripción',
        errors,
        max: 300,
      }));
      assert.equal(errors.length, 0);
      assert.equal(value, expected);
    });
  }

  const invalidTexts = [
    ['nulo', null],
    ['indefinido', undefined],
    ['número', 123],
    ['booleano', false],
    ['arreglo', ['texto']],
    ['objeto', { text: 'x' }],
    ['vacío', ''],
    ['solo espacios', '     '],
    ['más de 300 caracteres', 'x'.repeat(301)],
    ['salto de línea', 'linea\nnueva'],
    ['retorno de carro', 'linea\rnueva'],
    ['tabulador', 'linea\tcon\ttab'],
    ['carácter nulo', 'texto\u0000'],
    ['campana', 'texto\u0007'],
    ['escape', 'texto\u001b'],
    ['delete', 'texto\u007f'],
  ];

  for (const [name, text] of invalidTexts) {
    await t.test(`rechaza texto ${name}`, () => {
      const { errors } = capture((errors) => parseText(text, {
        field: 'description',
        label: 'La descripción',
        errors,
        max: 300,
      }));
      assert.equal(errors.length, 1);
      assert.equal(errors.items[0].field, 'description');
      expectValidationError(errors);
    });
  }

  await t.test('permite omitir un texto opcional', () => {
    const { errors, value } = capture((errors) => parseText(undefined, {
      field: 'q',
      label: 'La búsqueda',
      errors,
      required: false,
    }));
    assert.equal(errors.length, 0);
    assert.equal(value, undefined);
  });

  await t.test('respeta el mínimo de caracteres', () => {
    const { errors } = capture((errors) => parseText('ab', {
      field: 'name',
      label: 'El nombre',
      errors,
      min: 3,
    }));
    assert.equal(errors.length, 1);
  });
});

test('validación de enumeraciones', async (t) => {
  for (const value of ['INCOME', 'EXPENSE']) {
    await t.test(`acepta el valor ${value}`, () => {
      const { errors, value: parsed } = capture((errors) => parseEnum(value, ['INCOME', 'EXPENSE'], {
        field: 'type',
        label: 'El tipo',
        errors,
      }));
      assert.equal(errors.length, 0);
      assert.equal(parsed, value);
    });
  }

  for (const [name, value] of [
    ['minúsculas', 'income'],
    ['capitalizado', 'Income'],
    ['desconocido', 'TRANSFER'],
    ['vacío', ''],
    ['nulo', null],
    ['indefinido', undefined],
    ['número', 1],
  ]) {
    await t.test(`rechaza enum ${name}`, () => {
      const { errors } = capture((errors) => parseEnum(value, ['INCOME', 'EXPENSE'], {
        field: 'type',
        label: 'El tipo',
        errors,
      }));
      assert.equal(errors.length, 1);
      expectValidationError(errors);
    });
  }
});

test('validación de UUID', async (t) => {
  const validUuids = [
    'f85e154b-641c-4bcd-81dc-ee45dd91a4de',
    '00000000-0000-4000-8000-000000000000',
    'FFFFFFFF-FFFF-4FFF-8FFF-FFFFFFFFFFFF',
  ];

  for (const uuid of validUuids) {
    await t.test(`acepta el UUID ${uuid}`, () => {
      const { errors, value } = capture((errors) => parseUuid(uuid, {
        field: 'categoryId',
        label: 'La categoría',
        errors,
      }));
      assert.equal(errors.length, 0);
      assert.equal(value, uuid.toLowerCase());
    });
  }

  const invalidUuids = [
    ['nulo', null],
    ['indefinido', undefined],
    ['vacío', ''],
    ['sin guiones', 'f85e154b641c4bcd81dcee45dd91a4de'],
    ['corto', 'f85e154b-641c-4bcd-81dc-ee45dd91a4d'],
    ['largo', 'f85e154b-641c-4bcd-81dc-ee45dd91a4de1'],
    ['caracteres inválidos', 'z85e154b-641c-4bcd-81dc-ee45dd91a4de'],
    ['guiones mal ubicados', 'f85e-154b-641c-4bcd-81dc-ee45dd91a4de'],
    ['número', 123],
    ['objeto', {}],
    ['texto', 'no-es-un-uuid'],
    ['espacios', ' f85e154b-641c-4bcd-81dc-ee45dd91a4de '],
  ];

  for (const [name, uuid] of invalidUuids) {
    await t.test(`rechaza UUID ${name}`, () => {
      const { errors } = capture((errors) => parseUuid(uuid, {
        field: 'categoryId',
        label: 'La categoría',
        errors,
      }));
      assert.equal(errors.length, 1);
      expectValidationError(errors);
    });
  }
});

test('validación de enteros positivos', async (t) => {
  const validValues = [
    ['1', 1],
    ['2', 2],
    ['01', 1],
    ['10', 10],
    ['100', 100],
    [' 25 ', 25],
    ['9007199254740991', 9007199254740991],
  ];

  for (const [input, expected] of validValues) {
    await t.test(`acepta el entero ${JSON.stringify(input)}`, () => {
      const { errors, value } = capture((errors) => parsePositiveInteger(input, {
        field: 'page',
        label: 'La página',
        errors,
      }));
      assert.equal(errors.length, 0);
      assert.equal(value, expected);
    });
  }

  for (const [name, input] of [
    ['negativo', '-1'],
    ['cero', '0'],
    ['decimal', '1.5'],
    ['texto', 'abc'],
    ['espacios', '   '],
    ['exponente', '1e3'],
    ['muy grande', '999999999999999999999999'],
    ['número', 3],
    ['booleano', true],
  ]) {
    await t.test(`rechaza entero ${name}`, () => {
      const { errors, value } = capture((errors) => parsePositiveInteger(input, {
        field: 'page',
        label: 'La página',
        errors,
      }));
      assert.equal(value, undefined);
      assert.equal(errors.length, 1);
      expectValidationError(errors);
    });
  }

  await t.test('usa el valor predeterminado cuando el parámetro no está definido', () => {
    for (const input of [undefined, null, '']) {
      const { errors, value } = capture((errors) => parsePositiveInteger(input, {
        field: 'page',
        label: 'La página',
        errors,
        defaultValue: 1,
      }));
      assert.equal(errors.length, 0);
      assert.equal(value, 1);
    }
  });

  await t.test('aplica el máximo configurado', () => {
    const { errors } = capture((errors) => parsePositiveInteger('101', {
      field: 'limit',
      label: 'El límite',
      errors,
      max: 100,
    }));
    assert.equal(errors.length, 1);
    assert.match(errors.items[0].message, /no puede ser mayor que 100/);
  });
});
