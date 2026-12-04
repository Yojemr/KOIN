import { Typography } from '@mui/material';
import { AuthShell } from '../components/AuthShell.jsx';
import { RegisterForm } from '../components/RegisterForm.jsx';

export function RegisterPage({ onShowLogin }) {
  return (
    <AuthShell
      title="Crea tu cuenta"
      subtitle="Configura tu moneda y tu presupuesto base desde el inicio."
      footer={(
        <Typography variant="caption" color="text.secondary">
          Usa una contraseña única y difícil de adivinar.
        </Typography>
      )}
    >
      <RegisterForm onShowLogin={onShowLogin} />
    </AuthShell>
  );
}
