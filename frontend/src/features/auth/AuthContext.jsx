import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ApiError } from '../../shared/api/client.js';
import { authService as defaultAuthService } from './auth.service.js';
import { sessionStore as defaultSessionStore } from './auth.storage.js';

const AuthContext = createContext(null);

const LOADING = { status: 'loading', user: null, token: null };
const ANONYMOUS = { status: 'anonymous', user: null, token: null };

/**
 * Traduce los errores de la API a mensajes útiles para la interfaz.
 * El cliente HTTP compartido expone `status`, `code` y `message`.
 */
export function messageFor(error, fallback = 'No pudimos completar la operación.') {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'EMAIL_TAKEN':
        return 'Ya existe una cuenta con ese correo.';
      case 'INVALID_CREDENTIALS':
        return 'El correo o la contraseña no son correctos.';
      case 'AUTH_REQUIRED':
      case 'INVALID_TOKEN':
        return 'Tu sesión no es válida o expiró. Inicia sesión de nuevo.';
      case 'CONFLICT':
        return error.message || 'La operación entra en conflicto con tus datos actuales.';
      case 'VALIDATION_ERROR':
        return error.message || 'Revisa los datos enviados.';
      default:
        return error.message || fallback;
    }
  }

  if (error instanceof TypeError) {
    return 'No pudimos conectar con el servidor. Revisa tu conexión.';
  }

  return fallback;
}

/**
 * Estado global de sesión del módulo de autenticación.
 *
 * `service` y `store` son inyectables para poder probar el proveedor sin red
 * ni localStorage. En producción se usan los valores por defecto.
 */
export function AuthProvider({
  children,
  service = defaultAuthService,
  store = defaultSessionStore,
}) {
  const [session, setSession] = useState(LOADING);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pending, setPending] = useState(false);

  const persist = useCallback((token, user) => {
    store.writeSession({ token, user });
    setSession({ status: 'authenticated', token, user });
  }, [store]);

  const signOut = useCallback((message = null) => {
    store.clearSession();
    setSession(ANONYMOUS);
    setError(null);
    setNotice(message);
  }, [store]);

  // Revalida la sesión persistida contra la API al arrancar.
  useEffect(() => {
    let active = true;
    const cached = store.readSession();

    if (!cached?.token) {
      setSession(ANONYMOUS);
      return () => { active = false; };
    }

    setSession({ status: 'loading', token: cached.token, user: cached.user });

    (async () => {
      try {
        const user = await service.getProfile(cached.token);
        if (!active) return;
        persist(cached.token, user);
      } catch (caught) {
        if (!active) return;

        if (caught instanceof ApiError && caught.status === 401) {
          store.clearSession();
          setSession(ANONYMOUS);
          setError('Tu sesión expiró. Inicia sesión de nuevo.');
          return;
        }

        if (cached.user) {
          // Sin conexión: se conserva el perfil cacheado y se avisa.
          setSession({ status: 'authenticated', token: cached.token, user: cached.user });
          setNotice('No pudimos verificar tu sesión con el servidor. Revisa tu conexión.');
          return;
        }

        setSession(ANONYMOUS);
        setError(messageFor(caught, 'No pudimos verificar tu sesión.'));
      }
    })();

    return () => { active = false; };
  }, [service, store, persist]);

  const login = useCallback(async (credentials) => {
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const { token, user } = await service.login(credentials);
      persist(token, user);
      setNotice('Sesión iniciada correctamente.');
      return true;
    } catch (caught) {
      setError(messageFor(caught, 'No pudimos iniciar sesión.'));
      return false;
    } finally {
      setPending(false);
    }
  }, [service, persist]);

  const register = useCallback(async (input) => {
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const { token, user } = await service.register(input);
      persist(token, user);
      setNotice('Tu cuenta se creó correctamente.');
      return true;
    } catch (caught) {
      setError(messageFor(caught, 'No pudimos crear tu cuenta.'));
      return false;
    } finally {
      setPending(false);
    }
  }, [service, persist]);

  const updateProfile = useCallback(async (patch) => {
    if (!session.token) {
      setError('Tu sesión no está activa. Inicia sesión de nuevo.');
      return false;
    }

    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const user = await service.updateProfile(session.token, patch);
      persist(session.token, user);
      setNotice('Perfil actualizado.');
      return true;
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        signOut('Tu sesión expiró. Inicia sesión de nuevo.');
        return false;
      }
      setError(messageFor(caught, 'No pudimos guardar los cambios.'));
      return false;
    } finally {
      setPending(false);
    }
  }, [session.token, service, persist, signOut]);

  const deleteAccount = useCallback(async () => {
    if (!session.token) {
      setError('Tu sesión no está activa. Inicia sesión de nuevo.');
      return false;
    }

    setPending(true);
    setError(null);
    setNotice(null);

    try {
      await service.deleteAccount(session.token);
      signOut('Tu cuenta se eliminó. Puedes crear otra cuando quieras.');
      return true;
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        signOut('Tu sesión expiró. Inicia sesión de nuevo.');
        return false;
      }
      setError(messageFor(caught, 'No pudimos eliminar tu cuenta.'));
      return false;
    } finally {
      setPending(false);
    }
  }, [session.token, service, signOut]);

  const refreshProfile = useCallback(async () => {
    if (!session.token) return false;

    try {
      const user = await service.getProfile(session.token);
      persist(session.token, user);
      return true;
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        signOut('Tu sesión expiró. Inicia sesión de nuevo.');
        return false;
      }
      setError(messageFor(caught, 'No pudimos actualizar tu perfil.'));
      return false;
    }
  }, [session.token, service, persist, signOut]);

  const logout = useCallback(() => {
    signOut('Cerraste sesión.');
  }, [signOut]);

  const value = useMemo(() => ({
    status: session.status,
    user: session.user,
    token: session.token,
    isAuthenticated: session.status === 'authenticated',
    pending,
    error,
    notice,
    login,
    register,
    logout,
    updateProfile,
    deleteAccount,
    refreshProfile,
    clearError: () => setError(null),
    clearNotice: () => setNotice(null),
  }), [
    session, pending, error, notice,
    login, register, logout, updateProfile, deleteAccount, refreshProfile,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  }
  return context;
}
