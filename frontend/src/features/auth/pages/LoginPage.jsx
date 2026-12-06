import { AuthShell } from '../components/AuthShell.jsx';
import { LoginForm } from '../components/LoginForm.jsx';
export function LoginPage({ onShowRegister, onRecover, onBack }) {
  return (
    <AuthShell
      title="Inicia sesión"
      subtitle="Accede a tus ingresos, gastos y presupuestos."
      footer="Tu contraseña nunca se guarda en el navegador."
      onBack={onBack}
    >
      <LoginForm onShowRegister={onShowRegister} onRecover={onRecover} />
    </AuthShell>
  );
}
