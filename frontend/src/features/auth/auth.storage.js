import { SESSION_STORAGE_KEY } from './auth.constants.js';

/**
 * Acceso tolerante a localStorage.
 *
 * Puede fallar en modo privado, con cookies bloqueadas o durante el render en
 * servidor. En esos casos el módulo funciona sin persistencia en lugar de
 * romper la aplicación.
 */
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

/**
 * Lee la sesión persistida.
 * @returns {{ token: string, user: object | null } | null}
 */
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

/**
 * Guarda el token y una copia del perfil para poder pintar la interfaz al
 * instante mientras se revalida la sesión contra la API.
 */
export function writeSession({ token, user }) {
  const storage = getStorage();
  if (!storage || typeof token !== 'string' || token.length === 0) return;

  try {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token, user: user ?? null }));
  } catch {
    // Sin espacio o sin permisos: la sesión seguirá viva en memoria.
  }
}

export function clearSession() {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Nada que limpiar.
  }
}

export const sessionStore = { readSession, writeSession, clearSession };
