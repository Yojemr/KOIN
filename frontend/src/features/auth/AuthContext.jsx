import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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

  /**
   * Generación de sesión. Cada cierre de sesión la incrementa para que las
   * respuestas de solicitudes iniciadas antes del cierre no puedan volver a
   * autenticar al usuario.
   */
  const generation = useRef(0);

  const isCurrent = useCallback(
    (value) => generation.current === value,
    [],
  );

  const persist = useCallback((token, user, expectedGeneration) => {
    if (expectedGeneration !== undefined && !isCurrent(expectedGeneration)) {
      return false;
    }

    store.writeSession({ token, user });
    setSession({ status: 'authenticated', token, user });
    return true;
  }, [store, isCurrent]);

  const signOut = useCallback((message = null) => {
    generation.current += 1;
    store.clearSession();
    setSession(ANONYMOUS);
    setPending(false);
    setError(null);
    setNotice(message);
  }, [store]);

  // Revalida la sesión persistida contra la API al arrancar. Una sesión que no
  // se pueda verificar no se considera autenticada.
  useEffect(() => {
    let active = true;
    const startedAt = generation.current;
    const cached = store.readSession();

    if (!cached?.token) {
      setSession(ANONYMOUS);
      return () => { active = false; };
    }

    setSession({ status: 'loading', token: cached.token, user: cached.user });

    (async () => {
      try {
        const user = await service.getProfile(cached.token);
        if (!active || !isCurrent(startedAt)) return;
        persist(cached.token, user, startedAt);
      } catch (caught) {
        if (!active || !isCurrent(startedAt)) return;

        if (caught instanceof ApiError && caught.status === 401) {
          store.clearSession();
          setSession(ANONYMOUS);
          setError('Tu sesión expiró. Inicia sesión de nuevo.');
          return;
        }

        // Sin respuesta del servidor no se puede confirmar la identidad:
        // se descarta la sesión local en lugar de confiar en el token.
        store.clearSession();
        setSession(ANONYMOUS);
        setError(messageFor(caught, 'No pudimos verificar tu sesión. Inicia sesión de nuevo.'));
      }
    })();

    return () => { active = false; };
  }, [service, store, persist, isCurrent]);

  const login = useCallback(async (credentials) => {
    const startedAt = generation.current;
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const { token, user } = await service.login(credentials);
      if (!isCurrent(startedAt)) return false;
      persist(token, user, startedAt);
      setNotice('Sesión iniciada correctamente.');
      return true;
    } catch (caught) {
      if (!isCurrent(startedAt)) return false;
      setError(messageFor(caught, 'No pudimos iniciar sesión.'));
      return false;
    } finally {
      if (isCurrent(startedAt)) setPending(false);
    }
  }, [service, persist, isCurrent]);

  const register = useCallback(async (input) => {
    const startedAt = generation.current;
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const { token, user } = await service.register(input);
      if (!isCurrent(startedAt)) return false;
      persist(token, user, startedAt);
      setNotice('Tu cuenta se creó correctamente.');
      return true;
    } catch (caught) {
      if (!isCurrent(startedAt)) return false;
      setError(messageFor(caught, 'No pudimos crear tu cuenta.'));
      return false;
    } finally {
      if (isCurrent(startedAt)) setPending(false);
    }
  }, [service, persist, isCurrent]);

  const updateProfile = useCallback(async (patch) => {
    if (!session.token) {
      setError('Tu sesión no está activa. Inicia sesión de nuevo.');
      return false;
    }

    const startedAt = generation.current;
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const user = await service.updateProfile(session.token, patch);
      if (!isCurrent(startedAt)) return false;
      persist(session.token, user, startedAt);
      setNotice('Perfil actualizado.');
      return true;
    } catch (caught) {
      if (!isCurrent(startedAt)) return false;

      if (caught instanceof ApiError && caught.status === 401) {
        signOut('Tu sesión expiró. Inicia sesión de nuevo.');
        return false;
      }

      setError(messageFor(caught, 'No pudimos guardar los cambios.'));
      return false;
    } finally {
      if (isCurrent(startedAt)) setPending(false);
    }
  }, [session.token, service, persist, signOut, isCurrent]);

  const deleteAccount = useCallback(async () => {
    if (!session.token) {
      setError('Tu sesión no está activa. Inicia sesión de nuevo.');
      return false;
    }

    const startedAt = generation.current;
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      await service.deleteAccount(session.token);
      if (!isCurrent(startedAt)) return false;
      signOut('Tu cuenta se eliminó. Puedes crear otra cuando quieras.');
      return true;
    } catch (caught) {
      if (!isCurrent(startedAt)) return false;

      if (caught instanceof ApiError && caught.status === 401) {
        signOut('Tu sesión expiró. Inicia sesión de nuevo.');
        return false;
      }

      setError(messageFor(caught, 'No pudimos eliminar tu cuenta.'));
      return false;
    } finally {
      if (isCurrent(startedAt)) setPending(false);
    }
  }, [session.token, service, signOut, isCurrent]);

  const refreshProfile = useCallback(async () => {
    if (!session.token) return false;

    const startedAt = generation.current;

    try {
      const user = await service.getProfile(session.token);
      if (!isCurrent(startedAt)) return false;
      persist(session.token, user, startedAt);
      return true;
    } catch (caught) {
      if (!isCurrent(startedAt)) return false;

      if (caught instanceof ApiError && caught.status === 401) {
        signOut('Tu sesión expiró. Inicia sesión de nuevo.');
        return false;
      }

      setError(messageFor(caught, 'No pudimos actualizar tu perfil.'));
      return false;
    }
  }, [session.token, service, persist, signOut, isCurrent]);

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
