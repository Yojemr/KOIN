import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { jwtVerify, SignJWT } from 'jose';
import { HttpError } from '../../http-errors.js';
const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const SCRYPT_PARAMETERS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const TOKEN_ISSUER = 'koin-api';
export const TOKEN_AUDIENCE = 'koin-web';
function encode(value) {
  return Buffer.from(value).toString('base64url');
}
function decode(value) {
  return Buffer.from(value, 'base64url');
}
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, KEY_LENGTH, SCRYPT_PARAMETERS);
  return [
    'scrypt',
    SCRYPT_PARAMETERS.N,
    SCRYPT_PARAMETERS.r,
    SCRYPT_PARAMETERS.p,
    encode(salt),
    encode(derived),
  ].join('$');
}
export async function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, saltText, hashText] = parts;
  const parameters = { N: Number(n), r: Number(r), p: Number(p), maxmem: SCRYPT_PARAMETERS.maxmem };
  if (![parameters.N, parameters.r, parameters.p].every((value) => Number.isInteger(value) && value > 0)) {
    return false;
  }
  try {
    const salt = decode(saltText);
    const expected = decode(hashText);
    if (salt.length === 0 || expected.length === 0) return false;
    const derived = await scrypt(password, salt, expected.length, parameters);
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
function secretKey(secret) {
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres.');
  }
  return new TextEncoder().encode(secret);
}
export async function createToken(userId, { secret, expiresIn = '7d' }) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(userId)
    .setIssuer(TOKEN_ISSUER)
    .setAudience(TOKEN_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKey(secret));
}
export async function verifyToken(token, { secret }) {
  try {
    const { payload } = await jwtVerify(token, secretKey(secret), {
      algorithms: ['HS256'],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new Error('Token sin sujeto.');
    }
    return payload;
  } catch {
    throw new HttpError(401, 'INVALID_TOKEN', 'La sesión no es válida o ha expirado.');
  }
}
export function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role ?? 'USER',
    currency: user.currency,
    baseBudget: user.baseBudget === null || user.baseBudget === undefined
      ? null
      : user.baseBudget.toString(),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
