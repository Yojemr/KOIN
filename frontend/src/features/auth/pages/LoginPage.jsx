import { Typography } from '@mui/material';
import { AuthShell } from '../components/AuthShell.jsx';
import { LoginForm } from '../components/LoginForm.jsx';

export function LoginPage({ onShowRegister }) {
  return (
    <AuthShell
      title="Inicia sesión"
      subtitle="Accede a tus ingresos, gastos y presupuestos."
      footer={(
        <Typography variant="caption" color="text.secondary">
          Tu contraseña nunca se guarda en el navegador.
        </Typography>
      )}
    >
      <LoginForm onShowRegister={onShowRegister} />
    </AuthShell>
  );
}
