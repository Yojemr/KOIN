/**
 * Punto de entrada público del módulo de autenticación y perfil.
 *
 * El resto de la aplicación solo necesita importar desde aquí:
 *   import { AuthProvider, RequireAuth, useAuth } from './features/auth';
 */
export { AuthProvider, useAuth, messageFor } from './AuthContext.jsx';
export { AuthFlow } from './AuthFlow.jsx';
export { RequireAuth } from './RequireAuth.jsx';
export { LoginPage } from './pages/LoginPage.jsx';
export { RegisterPage } from './pages/RegisterPage.jsx';
export { ProfilePage } from './pages/ProfilePage.jsx';
export { authService, createAuthService } from './auth.service.js';
export {
  validateLoginForm,
  validateRegisterForm,
  validateProfileForm,
} from './auth.validation.js';
export {
  CURRENCIES,
  CURRENCY_CODES,
  DEFAULT_CURRENCY,
  SESSION_STORAGE_KEY,
} from './auth.constants.js';
