import { useEffect, useState } from 'react';
import { financeService } from '../../shared/api/finance.service.js';

export default function AdminPage({ token }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    financeService.adminUsers(token).then((rows) => { if (active) setUsers(rows); })
      .catch((caught) => { if (active) setError(caught.message || 'No se pudieron cargar los usuarios.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);
  const changeRole = async (user, role) => {
    try {
      const updated = await financeService.updateUserRole(token, user.id, role);
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (caught) { setError(caught.message || 'No se pudo cambiar el rol.'); }
  };
  return <section className="page-section"><header className="page-heading"><div><p className="eyebrow">Administración</p><h1>Usuarios</h1><p>Gestiona los roles de acceso a KOIN.</p></div></header>
    {error && <p role="alert" className="inline-error">{error}</p>}
    {loading ? <p role="status">Cargando usuarios…</p> : <div className="movements-table-card"><table className="movements-table"><thead><tr><th>Nombre</th><th>Correo</th><th>Moneda</th><th>Rol</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td>{user.name}</td><td>{user.email}</td><td>{user.currency}</td><td><select aria-label={`Rol de ${user.email}`} value={user.role} onChange={(event) => changeRole(user, event.target.value)}><option value="USER">Usuario</option><option value="ADMIN">Administrador</option></select></td></tr>)}</tbody></table></div>}
  </section>;
}
