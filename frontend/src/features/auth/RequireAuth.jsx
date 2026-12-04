import { useAuth } from './AuthContext.jsx';
import { AuthFlow } from './AuthFlow.jsx';
import { AuthLoading } from './components/AuthLoading.jsx';

/**
 * Protege el contenido de otros módulos.
 *
 * Uso sugerido por el líder:
 *   <RequireAuth>
 *     <PanelMensual />
 *   </RequireAuth>
 *
 * Mientras se revalida la sesión muestra una pantalla de carga; si no hay
 * sesión, muestra el flujo de autenticación.
 */
export function RequireAuth({ children, fallback }) {
  const { status } = useAuth();

  if (status === 'loading') {
    return <AuthLoading />;
  }

  if (status !== 'authenticated') {
    return fallback ?? <AuthFlow />;
  }

  return children;
}
