import { SESSION_STORAGE_KEY } from './auth.constants.js';
function getStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}
function isStoredUser(value) {
  return Boolean(
    value
    && typeof value === 'object'
    && typeof value.id === 'string'
    && typeof value.email === 'string'
    && typeof value.name === 'string'
    && typeof value.currency === 'string',
  );
}
export function readSession() {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.token !== 'string' || parsed.token.length === 0) {
      return null;
    }
    return {
      token: parsed.token,
      user: isStoredUser(parsed.user) ? parsed.user : null,
    };
  } catch {
    return null;
  }
}
export function writeSession({ token, user }) {
  const storage = getStorage();
  if (!storage || typeof token !== 'string' || token.length === 0) return;
  try {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token, user: user ?? null }));
  } catch {
  }
}
export function clearSession() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(SESSION_STORAGE_KEY);
  } catch {
  }
}
export const sessionStore = { readSession, writeSession, clearSession };
