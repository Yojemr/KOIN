import { useAuth } from './AuthContext.jsx';
import { AuthFlow } from './AuthFlow.jsx';
import { AuthLoading } from './components/AuthLoading.jsx';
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
