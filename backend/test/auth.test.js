import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SignJWT } from 'jose';
import { HttpError } from '../src/http-errors.js';
import {
  createToken,
  hashPassword,
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
  toPublicUser,
  verifyPassword,
  verifyToken,
} from '../src/modules/auth/auth.service.js';
import { validateLogin, validateRegister } from '../src/modules/auth/auth.validation.js';

const SECRET = 'clave-de-pruebas-con-mas-de-32-caracteres-para-firmar';

function validRegistration(overrides = {}) {
  return {
    email: 'persona@example.test',
    name: 'Persona Ficticia',
    password: 'ClaveSegura123!',
    currency: 'COP',
    ...overrides,
  };
}

function expectValidationError(run, field) {
  assert.throws(
    run,
    (error) => {
      assert.ok(error instanceof HttpError);
      assert.equal(error.status, 422);
      assert.equal(error.code, 'VALIDATION_ERROR');
      if (field) {
        assert.ok(error.details.some((detail) => detail.field === field));
      }
      return true;
    },
  );
}

test('scrypt procesa completa una contraseña multibyte admitida en registro y login', async () => {
  const password = `${'á'.repeat(48)}1!`;
  assert.ok(Buffer.byteLength(password, 'utf8') > 72);
  assert.equal(validateRegister(validRegistration({ password })).password, password);
  assert.equal(validateLogin({ email: 'persona@example.test', password }).password, password);
  const hash = await hashPassword(password);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword(password.slice(0, -1), hash), false);
});

test('validación del registro de usuarios', async (t) => {
  await t.test('acepta un registro completo', () => {
    const result = validateRegister(validRegistration({ baseBudget: '1500000.5000' }));
    assert.deepEqual(result, {
      email: 'persona@example.test',
      name: 'Persona Ficticia',
      password: 'ClaveSegura123!',
      currency: 'COP',
      baseBudget: '1500000.5000',
    });
  });

  await t.test('normaliza correo, nombre y moneda', () => {
    const result = validateRegister(validRegistration({
      email: '  Persona@Example.TEST  ',
      name: '  Persona Ficticia  ',
      currency: ' cop ',
    }));
    assert.equal(result.email, 'persona@example.test');
    assert.equal(result.name, 'Persona Ficticia');
    assert.equal(result.currency, 'COP');
  });

  await t.test('permite omitir el presupuesto base', () => {
    assert.equal(validateRegister(validRegistration()).baseBudget, null);
    assert.equal(validateRegister(validRegistration({ baseBudget: null })).baseBudget, null);
  });

  await t.test('acepta presupuesto base cero', () => {
    assert.equal(validateRegister(validRegistration({ baseBudget: '0' })).baseBudget, '0');
    assert.equal(validateRegister(validRegistration({ baseBudget: '0.0000' })).baseBudget, '0.0000');
  });

  const invalidEmails = [
    ['vacío', ''],
    ['solo espacios', '   '],
    ['sin arroba', 'persona.example.test'],
    ['sin dominio', 'persona@'],
    ['sin usuario', '@example.test'],
    ['sin punto', 'persona@example'],
    ['dominio corto', 'persona@example.t'],
    ['con espacios', 'per sona@example.test'],
    ['dos arrobas', 'persona@@example.test'],
    ['número', 123],
    ['nulo', null],
    ['indefinido', undefined],
  ];

  for (const [name, email] of invalidEmails) {
    await t.test(`rechaza correo ${name}`, () => {
      expectValidationError(
        () => validateRegister(validRegistration({ email })),
        'email',
      );
    });
  }

  await t.test('rechaza un correo de más de 254 caracteres', () => {
    const email = `${'a'.repeat(250)}@example.test`;
    expectValidationError(() => validateRegister(validRegistration({ email })), 'email');
  });

  const invalidPasswords = [
    ['corto', 'Ab1!'],
    ['siete caracteres', 'Abc123!'],
    ['vacío', ''],
    ['solo espacios', '        '],
    ['más de 128 caracteres', `a${'b'.repeat(128)}`],
    ['número', 12345678],
    ['nulo', null],
    ['indefinido', undefined],
  ];

  for (const [name, password] of invalidPasswords) {
    await t.test(`rechaza contraseña ${name}`, () => {
      expectValidationError(
        () => validateRegister(validRegistration({ password })),
        'password',
      );
    });
  }

  await t.test('acepta contraseñas con espacios internos', () => {
    const password = 'frase secreta con espacios';
    assert.equal(validateRegister(validRegistration({ password })).password, password);
  });

  const invalidNames = [
    ['vacío', ''],
    ['solo espacios', '   '],
    ['demasiado largo', 'x'.repeat(101)],
    ['con salto de línea', 'Nombre\nApellido'],
    ['número', 12],
    ['nulo', null],
    ['indefinido', undefined],
  ];

  for (const [name, value] of invalidNames) {
    await t.test(`rechaza nombre ${name}`, () => {
      expectValidationError(
        () => validateRegister(validRegistration({ name: value })),
        'name',
      );
    });
  }

  const invalidCurrencies = [
    ['vacía', ''],
    ['dos letras', 'CO'],
    ['cuatro letras', 'COLP'],
    ['con números', 'C0P'],
    ['con espacio', 'C P'],
    ['número', 170],
    ['nulo', null],
  ];

  for (const [name, currency] of invalidCurrencies) {
    await t.test(`rechaza moneda ${name}`, () => {
      expectValidationError(
        () => validateRegister(validRegistration({ currency })),
        'currency',
      );
    });
  }

  const invalidBudgets = [
    ['negativo', '-1'],
    ['con coma', '1,5'],
    ['texto', 'mucho'],
    ['más de cuatro decimales', '1.23456'],
    ['demasiado grande', '1000000000000000'],
    ['número', 100],
    ['booleano', true],
  ];

  for (const [name, baseBudget] of invalidBudgets) {
    await t.test(`rechaza presupuesto ${name}`, () => {
      expectValidationError(
        () => validateRegister(validRegistration({ baseBudget })),
        'baseBudget',
      );
    });
  }

  await t.test('rechaza campos desconocidos', () => {
    expectValidationError(
      () => validateRegister(validRegistration({ role: 'admin' })),
      'role',
    );
  });

  for (const [name, body] of [
    ['nulo', null],
    ['arreglo', []],
    ['texto', 'registro'],
    ['número', 1],
  ]) {
    await t.test(`rechaza un cuerpo ${name}`, () => {
      expectValidationError(() => validateRegister(body), 'body');
    });
  }

  await t.test('acumula los errores de varios campos', () => {
    try {
      validateRegister({ email: 'roto', name: '', password: '123', currency: 'XX' });
      assert.fail('Debió lanzar un error.');
    } catch (error) {
      assert.deepEqual(
        error.details.map((detail) => detail.field).sort(),
        ['currency', 'email', 'name', 'password'],
      );
    }
  });
});

test('validación del inicio de sesión', async (t) => {
  await t.test('acepta credenciales con formato válido', () => {
    assert.deepEqual(validateLogin({
      email: ' Persona@Example.test ',
      password: 'ClaveSegura123!',
    }), {
      email: 'persona@example.test',
      password: 'ClaveSegura123!',
    });
  });

  await t.test('acepta contraseñas cortas en el inicio de sesión', () => {
    assert.equal(validateLogin({ email: 'persona@example.test', password: 'abc' }).password, 'abc');
  });

  for (const [name, body, field] of [
    ['sin correo', { password: 'ClaveSegura123!' }, 'email'],
    ['sin contraseña', { email: 'persona@example.test' }, 'password'],
    ['contraseña vacía', { email: 'persona@example.test', password: '' }, 'password'],
    ['contraseña nula', { email: 'persona@example.test', password: null }, 'password'],
    ['correo inválido', { email: 'roto', password: 'ClaveSegura123!' }, 'email'],
    ['campo desconocido', { email: 'persona@example.test', password: 'x', extra: 1 }, 'extra'],
    ['cuerpo nulo', null, 'body'],
  ]) {
    await t.test(`rechaza ${name}`, () => {
      expectValidationError(() => validateLogin(body), field);
    });
  }
});

test('contraseñas con scrypt', async (t) => {
  const password = 'ClaveSegura123!';
  const hash = await hashPassword(password);

  await t.test('genera un hash con formato reconocible', () => {
    const parts = hash.split('$');
    assert.equal(parts.length, 6);
    assert.equal(parts[0], 'scrypt');
    assert.equal(parts[1], '16384');
    assert.equal(parts[2], '8');
    assert.equal(parts[3], '1');
    assert.ok(parts[4].length > 0);
    assert.ok(parts[5].length > 0);
  });

  await t.test('no guarda la contraseña en claro', () => {
    assert.ok(!hash.includes(password));
  });

  await t.test('acepta la contraseña correcta', async () => {
    assert.equal(await verifyPassword(password, hash), true);
  });

  await t.test('rechaza una contraseña incorrecta', async () => {
    assert.equal(await verifyPassword('OtraClave123!', hash), false);
  });

  await t.test('rechaza una contraseña con diferencias de mayúsculas', async () => {
    assert.equal(await verifyPassword(password.toLowerCase(), hash), false);
  });

  await t.test('genera sales distintas para la misma contraseña', async () => {
    const second = await hashPassword(password);
    assert.notEqual(second, hash);
    assert.equal(await verifyPassword(password, second), true);
  });

  for (const [name, stored] of [
    ['nulo', null],
    ['indefinido', undefined],
    ['vacío', ''],
    ['formato ajeno', 'bcrypt$abc'],
    ['sin partes', 'scrypt$1$2'],
    ['algoritmo desconocido', 'argon2$16384$8$1$c2FsdA$aGFzaA'],
    ['parámetros inválidos', 'scrypt$0$8$1$c2FsdA$aGFzaA'],
    ['sal inválida', 'scrypt$16384$8$1$$aGFzaA'],
    ['hash inválido', 'scrypt$16384$8$1$c2FsdA$'],
  ]) {
    await t.test(`rechaza un hash almacenado ${name}`, async () => {
      assert.equal(await verifyPassword('ClaveSegura123!', stored), false);
    });
  }

  await t.test('rechaza contraseñas que no son texto', async () => {
    assert.equal(await verifyPassword(12345678, hash), false);
    assert.equal(await verifyPassword(null, hash), false);
  });
});

test('tokens JWT', async (t) => {
  const userId = 'f85e154b-641c-4bcd-81dc-ee45dd91a4de';
  const token = await createToken(userId, { secret: SECRET, expiresIn: '1h' });

  await t.test('genera un token compacto de tres segmentos', () => {
    assert.equal(token.split('.').length, 3);
  });

  await t.test('verifica un token propio', async () => {
    const payload = await verifyToken(token, { secret: SECRET });
    assert.equal(payload.sub, userId);
    assert.equal(payload.iss, TOKEN_ISSUER);
    assert.equal(payload.aud, TOKEN_AUDIENCE);
  });

  await t.test('rechaza un token expirado', async () => {
    const expired = await createToken(userId, { secret: SECRET, expiresIn: '-1s' });
    await assert.rejects(
      () => verifyToken(expired, { secret: SECRET }),
      (error) => error instanceof HttpError
        && error.status === 401
        && error.code === 'INVALID_TOKEN',
    );
  });

  await t.test('rechaza un token firmado con otra clave', async () => {
    await assert.rejects(
      () => verifyToken(token, { secret: 'otra-clave-con-mas-de-32-caracteres-para-firmar' }),
      (error) => error.code === 'INVALID_TOKEN',
    );
  });

  await t.test('rechaza un token alterado', async () => {
    const [header, payload, signature] = token.split('.');
    const replacement = signature[0] === 'A' ? 'B' : 'A';
    const altered = `${header}.${payload}.${replacement}${signature.slice(1)}`;
    await assert.rejects(
      () => verifyToken(altered, { secret: SECRET }),
      (error) => error.code === 'INVALID_TOKEN',
    );
  });

  await t.test('rechaza un token con emisor ajeno', async () => {
    const foreign = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(userId)
      .setIssuer('otro-servicio')
      .setAudience(TOKEN_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(SECRET));

    await assert.rejects(
      () => verifyToken(foreign, { secret: SECRET }),
      (error) => error.code === 'INVALID_TOKEN',
    );
  });

  await t.test('rechaza un token con audiencia ajena', async () => {
    const foreign = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(userId)
      .setIssuer(TOKEN_ISSUER)
      .setAudience('otra-app')
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(SECRET));

    await assert.rejects(
      () => verifyToken(foreign, { secret: SECRET }),
      (error) => error.code === 'INVALID_TOKEN',
    );
  });

  await t.test('rechaza un token sin sujeto', async () => {
    const noSubject = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setIssuer(TOKEN_ISSUER)
      .setAudience(TOKEN_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode(SECRET));

    await assert.rejects(
      () => verifyToken(noSubject, { secret: SECRET }),
      (error) => error.code === 'INVALID_TOKEN',
    );
  });

  await t.test('rechaza un token mal formado', async () => {
    for (const value of ['', 'abc', 'a.b.c', '....']) {
      await assert.rejects(
        () => verifyToken(value, { secret: SECRET }),
        (error) => error.code === 'INVALID_TOKEN',
      );
    }
  });

  await t.test('exige un secreto suficientemente largo', async () => {
    await assert.rejects(() => createToken(userId, { secret: 'corto' }));
  });

  await t.test('convierte el usuario a una representación pública', () => {
    const now = new Date('2026-12-03T12:00:00.000Z');
    const publicUser = toPublicUser({
      id: userId,
      email: 'persona@example.test',
      name: 'Persona',
      role: 'USER',
      currency: 'COP',
      baseBudget: { toString: () => '1500000' },
      createdAt: now,
      updatedAt: now,
      passwordHash: 'no-debe-salir',
    });

    assert.deepEqual(publicUser, {
      id: userId,
      email: 'persona@example.test',
      name: 'Persona',
      role: 'USER',
      currency: 'COP',
      baseBudget: '1500000',
      createdAt: '2026-12-03T12:00:00.000Z',
      updatedAt: '2026-12-03T12:00:00.000Z',
    });
    assert.equal('passwordHash' in publicUser, false);
  });

  await t.test('convierte un presupuesto base nulo', () => {
    const now = new Date();
    const publicUser = toPublicUser({
      id: userId,
      email: 'persona@example.test',
      name: 'Persona',
      currency: 'COP',
      baseBudget: null,
      createdAt: now,
      updatedAt: now,
    });
    assert.equal(publicUser.baseBudget, null);
  });
});
