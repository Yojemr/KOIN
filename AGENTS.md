# KOIN

KOIN es un administrador web de finanzas personales. Cada integrante implementa y prueba el módulo que acuerde con el líder. El líder coordina los contratos, los cambios compartidos, la integración y los despliegues.

Consulta los [requisitos del taller](REQUIREMENTS.md), el [contrato de la API](docs/api-contract.md) y el [flujo de ramas y entregas](CONTRIBUTING.md). Para ejecutar el proyecto, sigue la [instalación local](README.md#instalación-local).

## Cómo trabajar en un módulo

1. Confirma con el líder qué funcionalidad te corresponde y qué rutas o datos consume. Si el cambio depende de otro módulo o de un PR en revisión, acuerda el contrato y la base de integración antes de cambiar archivos compartidos. Las vistas pueden desarrollarse con datos ficticios que respeten el contrato.
2. Actualiza `develop` y crea una rama `feature/<módulo>` desde esa base. Conserva los cambios locales existentes. Usa un nombre que identifique la tarea, por ejemplo `feature/transacciones-api`.

   ```sh
   git switch develop
   git pull --ff-only origin develop
   git switch -c feature/transacciones-api
   ```

3. Implementa el cambio en las carpetas de tu módulo. Incluye ahí sus componentes, hooks, servicios, validaciones y pruebas propias. Si necesitas una vista previa aislada, deja el montaje temporal fuera del commit.
4. Ejecuta las comprobaciones correspondientes, revisa el diff completo y sube únicamente los archivos del alcance acordado. Abre un PR hacia `develop` e indica el módulo, el comportamiento comprobado y el cambio de contrato o de integración, si aplica. Usa la plantilla de PR del repositorio.
5. Resuelve las conversaciones antes de integrar. El PR hacia `develop` necesita una aprobación humana de otro integrante. El líder coordina el *squash* y el PR final de `develop` a `main`, que necesita dos aprobaciones.

## Responsabilidades y carpetas

Los módulos de Express se ubican en `backend/src/modules/`. Las funcionalidades de React se ubican en `frontend/src/features/`.

| Responsabilidad | Carpetas asignadas | Trabajo del módulo |
| --- | --- | --- |
| Liderazgo e integración | Archivos compartidos, Prisma, CI y configuración de despliegue | Coordinar el modelo relacional y sus migraciones, el montaje de routers, Swagger, la navegación común, el cliente HTTP, las revisiones y la publicación. |
| Autenticación y perfil | Backend `auth/` y `users/`, frontend `auth/` | Registro, inicio de sesión con JWT, persistencia de sesión, rutas protegidas, cuenta y configuración de moneda y presupuesto base. Entregar la forma de obtener el usuario autenticado para los demás módulos. |
| Transacciones | `transactions/` en backend y frontend | CRUD de ingresos y gastos, filtros combinados, búsqueda por descripción y pantallas para consultar y editar movimientos. Comprobar la propiedad de los registros y sus categorías. |
| Categorías y presupuestos | `categories/` y `budgets/` en backend y frontend | Categorías personalizadas, límites mensuales, consumo y alertas. Verificar que cada usuario tenga un solo presupuesto por categoría y mes. |
| Dashboard y PWA | `dashboard/` en backend y frontend, recursos PWA en `frontend/public/` | Resumen mensual, indicadores, gráficos y diseño adaptable. Implementar manifiesto, íconos y service worker. Coordinar con el líder el registro del service worker en el arranque de React. |

## Cambios compartidos

- El alcance asignado permite crear y editar archivos propios del módulo. Los cambios a módulos ajenos, dependencias, integraciones o configuración global requieren acuerdo explícito del líder y de los responsables afectados.
- En el **backend**, coordina los cambios al esquema y las migraciones de Prisma, `backend/prisma7.config.ts`, el arranque de Express, CORS, el cliente Prisma, el manejo común de errores y `backend/src/openapi.json`. Entrega el router de tu módulo, sus rutas y ejemplos para que el líder pueda montarlo y documentarlo.
- En el **frontend**, coordina los cambios a `frontend/src/App.jsx`, `frontend/src/main.jsx`, `frontend/src/styles.css`, la navegación, el tema global y el cliente HTTP compartido. Entrega los componentes de entrada de tu módulo y las rutas que deben mostrarlos.
- El líder gestiona GitHub Actions, Neon, Render, Vercel y las variables compartidas. KOIN usa una base de desarrollo compartida en Neon. Prueba con datos ficticios y coordina cualquier migración, reinicio o cambio de esquema con el líder. Conserva las credenciales en variables de entorno locales o del servicio correspondiente.

## Arquitectura y alcance

- `frontend/` contiene React y Vite. Organizar por módulos de sesión y perfil, panel, transacciones, categorías y presupuestos. Mantener dentro de cada módulo sus componentes, servicios, hooks y estado. Usar custom hooks para encapsular lógica y consultas a la API.
- Construir la interfaz con componentes de Material UI y aplicar CSS personalizado con alcance limitado a cada vista o componente. Centralizar los temas claro y oscuro en MUI. Priorizar las vistas móviles y verificar la adaptación a pantallas de escritorio.
- `backend/` contiene Express y Prisma. Usar una API REST con validación de entrada, gestión centralizada de errores, JWT y documentación Swagger/OpenAPI. Actualizar el contrato al cambiar métodos, campos, estados o autenticación.
- PostgreSQL conserva usuarios, categorías, transacciones y presupuestos en un modelo normalizado con llaves foráneas y migraciones versionadas. Mantener la integridad entre las entidades asociadas a cada usuario.
- El frontend se despliega en Vercel y el backend en Render con PostgreSQL administrado. La PWA incorpora manifiesto con íconos, colores y modo independiente, y un service worker para recursos estáticos.

## Comprobaciones antes del PR

| Cambio | Comprobación |
| --- | --- |
| Backend | Desde `backend/`, ejecuta `pnpm db:validate`, `pnpm db:generate` y `pnpm test`. Prueba la ruta del módulo con datos ficticios y compara su respuesta con el contrato. |
| Frontend | Desde `frontend/`, ejecuta `pnpm build`. Comprueba la vista en móvil y escritorio, en ambos temas y en los estados de carga, error y lista vacía que correspondan. |
| Datos o migración | Verifica con el líder que la migración se aplica a una base de prueba vacía y que el modelo rechaza relaciones que vinculan datos de distintos usuarios. |
| PWA | Comprueba la instalación, el arranque y el alcance de la caché desde una URL con HTTPS. |

El PR debe incluir el resultado de las pruebas pertinentes y las capturas que ayuden a reproducir el comportamiento. Revisa los resultados de GitHub Actions cuando estén disponibles. Si la integración de Codex está habilitada, `@codex review` aporta una revisión complementaria.

## Criterios de revisión de código

1. Comprueba en la API que cada operación sobre transacciones, categorías, presupuestos y perfil limite el acceso al usuario autenticado. Verifica también los identificadores de las entidades vinculadas al crear o editar un registro.
2. Revisa que los cambios de sesión validen credenciales y expiración en el servidor. Excluye del repositorio y de los registros los tokens, contraseñas, archivos de entorno y datos financieros personales. Usa datos ficticios en demostraciones y pruebas.
3. Comprueba los movimientos y los cálculos mensuales con importes decimales exactos. Contrasta ingresos, egresos, balance y progreso del presupuesto con una suma manual y con casos al inicio y al cierre del mes.
4. Verifica que los filtros por fecha, tipo, categoría y texto se puedan combinar y que la interfaz contemple carga, error y listas vacías. Comprueba visualmente los flujos críticos en móvil y escritorio y en ambos temas.
5. Comprueba que el service worker limite la caché persistente a los recursos estáticos previstos y que las respuestas privadas de la API queden fuera de esa caché. Verifica la instalación y el arranque desde la URL de producción.
6. Antes de integrar un PR, verifica que sus cambios correspondan al hito, que las migraciones se puedan aplicar a una base de pruebas y que la evidencia corresponda al comportamiento modificado.

[Guía del Taller 4](https://app.notion.com/p/Taller-4-Desarrollo-backend-y-frontend-DB-Github-Deploy-42977e4d98fb80f3afb6fa7e2cc4c4cf)
