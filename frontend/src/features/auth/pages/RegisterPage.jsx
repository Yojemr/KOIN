import { AuthShell } from '../components/AuthShell.jsx';
import { RegisterForm } from '../components/RegisterForm.jsx';
export function RegisterPage({ onShowLogin, onBack }) {
  return (
    <AuthShell
      title="Crea tu cuenta"
      subtitle="Crea tu cuenta para comenzar a organizar tus finanzas."
      footer="Usa una contraseña única y difícil de adivinar."
      maxWidth={500}
      onBack={onBack}
    >
      <RegisterForm onShowLogin={onShowLogin} />
    </AuthShell>
  );
}
