# Módulo de autenticación y perfil

Registro, inicio de sesión con JWT, persistencia de sesión, rutas protegidas y
configuración personal (nombre, moneda y presupuesto base).

## Estructura

```text
features/auth/
  index.js                 Punto de entrada público del módulo
  AuthContext.jsx          Estado de sesión, acciones y `useAuth`
  AuthFlow.jsx             Flujo login → registro → perfil
  RequireAuth.jsx          Protección para el contenido de otros módulos
  auth.service.js          Llamadas a /auth y /users/me
  auth.storage.js          Persistencia tolerante del token
  auth.validation.js       Validaciones equivalentes a las del backend
  auth.constants.js        Clave de sesión y monedas sugeridas
  auth.css                 Estilos con alcance a `.koin-auth`
  components/              Formularios, campos y diálogos reutilizables
  pages/                   LoginPage, RegisterPage y ProfilePage
  preview/                 Vista previa aislada (no va a la navegación final)
```

## Integración (responsabilidad del líder)

El módulo no modifica archivos compartidos. Para integrarlo, el líder debe
envolver la aplicación con `AuthProvider` y proteger las vistas:

```jsx
import { AuthProvider, RequireAuth } from './features/auth';

export default function App() {
  return (
    <AuthProvider>
      <RequireAuth>
        <NavegacionPrincipal />
      </RequireAuth>
    </AuthProvider>
  );
}
```

Cualquier componente dentro del proveedor puede consultar la sesión:

```jsx
import { useAuth } from './features/auth';

function Encabezado() {
  const { user, logout, isAuthenticated } = useAuth();
  // ...
}
```

`RequireAuth` muestra el flujo de autenticación cuando no hay sesión y una
pantalla de carga mientras revalida el token. Si se prefiere una ruta propia
para el login, se puede pasar `fallback`:

```jsx
<RequireAuth fallback={<RutaLogin />}>
  <PanelMensual />
</RequireAuth>
```

## Contrato consumido

| Acción | Ruta | Respuesta usada |
| --- | --- | --- |
| Registro | `POST /api/v1/auth/register` | `{ data: { token, user } }` |
| Inicio de sesión | `POST /api/v1/auth/login` | `{ data: { token, user } }` |
| Perfil | `GET /api/v1/users/me` | `{ data: user }` |
| Actualizar perfil | `PATCH /api/v1/users/me` | `{ data: user }` |
| Eliminar cuenta | `DELETE /api/v1/users/me` | `204` |

El token se envía con el cliente HTTP compartido
(`frontend/src/shared/api/client.js`) mediante la opción `token`, que produce
`Authorization: Bearer <token>`.

## Decisiones de seguridad

- La contraseña nunca se guarda ni se registra; solo viaja en el cuerpo del
  registro o del inicio de sesión.
- El token se conserva en `localStorage` bajo `koin.auth.session.v1` para
  mantener la sesión entre visitas. Al arrancar se revalida con
  `GET /users/me`; un `401` limpia la sesión.
- Al cerrar sesión o eliminar la cuenta se borra el token del dispositivo.
- Los formularios validan en el cliente, pero el backend vuelve a validar y es
  la fuente de verdad.
- La eliminación de cuenta exige escribir `ELIMINAR` y advierte que borra
  movimientos, presupuestos y categorías.
- El cliente HTTP compartido no expone `error.details`; los errores de campo
  que solo detecta el servidor se muestran como mensaje general. Las reglas
  locales replican las del backend para cubrir los casos habituales.

## Vista previa y pruebas

La vista previa se sirve en `/src/features/auth/preview/` y no requiere
modificar `App.jsx`:

```sh
cd frontend
pnpm dev
# Abrir http://localhost:5173/src/features/auth/preview/
```

Necesita la API en `VITE_API_BASE_URL` (por defecto
`http://127.0.0.1:3000`). La vista previa incluye un botón para alternar entre
tema claro y oscuro.

Comprobaciones sugeridas:

1. Registro con nombre, correo nuevo, moneda, presupuesto base y contraseña.
2. Recarga de la página: la sesión debe mantenerse y el perfil revalidarse.
3. Cierre de sesión y nuevo inicio con las mismas credenciales.
4. Contraseña incorrecta: mensaje de error sin revelar qué campo falló.
5. Cambio de nombre, moneda y presupuesto base; recarga para confirmar.
6. Eliminación de cuenta con confirmación `ELIMINAR`.
7. Vista móvil y de escritorio, en tema claro y oscuro.
