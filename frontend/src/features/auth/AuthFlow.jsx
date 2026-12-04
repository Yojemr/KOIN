import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { AuthLoading } from './components/AuthLoading.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

/**
 * Flujo completo del módulo: inicio de sesión, registro y perfil.
 * Es la vista de entrada que el líder puede montar en la navegación.
 */
export function AuthFlow({ initialView = 'login' }) {
  const { status } = useAuth();
  const [view, setView] = useState(initialView);

  useEffect(() => {
    if (status === 'anonymous') setView('login');
  }, [status]);

  if (status === 'loading') {
    return <AuthLoading />;
  }

  if (status === 'authenticated') {
    return <ProfilePage />;
  }

  if (view === 'register') {
    return <RegisterPage onShowLogin={() => setView('login')} />;
  }

  return <LoginPage onShowRegister={() => setView('register')} />;
}
