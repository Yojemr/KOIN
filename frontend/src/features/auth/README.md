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
  docs/evidencias/         Capturas de las pruebas funcionales
```

La vista previa temporal se retiró del módulo conforme a `AGENTS.md`. La
integración y la prueba en la aplicación se coordinan con el líder.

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
- Una sesión que no se pueda verificar con el servidor **no se considera
  autenticada**: se borra el token local y se pide iniciar sesión de nuevo.
- Al cerrar sesión o eliminar la cuenta se borra el token del dispositivo.
- Las respuestas de solicitudes iniciadas antes de un cierre de sesión se
  descartan mediante una generación de sesión; no pueden volver a autenticar
  al usuario.
- Los formularios validan en el cliente, pero el backend vuelve a validar y es
  la fuente de verdad.
- La eliminación de cuenta exige escribir `ELIMINAR` y advierte que borra
  movimientos, presupuestos y categorías.
- El cliente HTTP compartido no expone `error.details`; los errores de campo
  que solo detecta el servidor se muestran como mensaje general. Las reglas
  locales replican las del backend para cubrir los casos habituales.

## Pruebas funcionales

Una vez integrado en la aplicación, verificar:

1. Registro con nombre, correo nuevo, moneda, presupuesto base y contraseña.
2. Validaciones locales: campos obligatorios, correo inválido, moneda distinta
   de tres letras, presupuesto con formato inválido y contraseñas que no
   coinciden.
3. Inicio de sesión con credenciales correctas e incorrectas.
4. Recarga de la página: la sesión se mantiene y el perfil se revalida con la
   API.
5. Expiración del JWT: con un token vencido, la aplicación vuelve al inicio de
   sesión y borra la sesión local.
6. Sesión no verificable: si `GET /users/me` falla por red, la aplicación no
   muestra el perfil ni considera autenticado al usuario.
7. Cierre de sesión durante una actualización pendiente: la respuesta tardía no
   debe restaurar la sesión.
8. Edición de nombre, moneda y presupuesto base; recarga para confirmar.
9. Eliminación de cuenta con confirmación `ELIMINAR`.
10. Vistas móvil y de escritorio, en tema claro y oscuro.

## Evidencias

Capturas de la verificación funcional, en escritorio y móvil y en ambos temas.
El botón de tema que aparece en las capturas pertenece al arnés temporal de
pruebas, no al módulo; el tema global lo coordina el líder.

| Vista | Captura |
| --- | --- |
| Login escritorio, tema claro | ![Login escritorio claro](docs/evidencias/01-login-escritorio-claro.png) |
| Perfil escritorio, tema claro | ![Perfil escritorio claro](docs/evidencias/02-perfil-escritorio-claro.png) |
| Perfil escritorio, tema oscuro | ![Perfil escritorio oscuro](docs/evidencias/03-perfil-escritorio-oscuro.png) |
| Perfil móvil, tema claro | ![Perfil móvil claro](docs/evidencias/04-perfil-movil-claro.png) |
| Perfil móvil, tema oscuro | ![Perfil móvil oscuro](docs/evidencias/05-perfil-movil-oscuro.png) |
| Login móvil, tema claro | ![Login móvil claro](docs/evidencias/06-login-movil-claro.png) |
| Login móvil, tema oscuro | ![Login móvil oscuro](docs/evidencias/07-login-movil-oscuro.png) |
