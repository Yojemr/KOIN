import { useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { AuthLoading } from './components/AuthLoading.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { RecoverPage } from './pages/RecoverPage.jsx';
export function AuthFlow({ initialView = 'login', onBack }) {
  const { status } = useAuth();
  const [view, setView] = useState(initialView);
  if (status === 'loading') {
    return <AuthLoading />;
  }
  if (status === 'authenticated') {
    return <ProfilePage onBack={onBack} />;
  }
  if (view === 'register') {
    return <RegisterPage onShowLogin={() => setView('login')} onBack={onBack} />;
  }
  if (view === 'recover') return <RecoverPage onBack={onBack} onShowLogin={() => setView('login')} />;
  return <LoginPage onShowRegister={() => setView('register')} onRecover={() => setView('recover')} onBack={onBack} />;
}
