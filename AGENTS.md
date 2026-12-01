# KOIN

## Arquitectura y alcance

- `frontend/` contiene React y Vite. Organizar por módulos de sesión y perfil, panel, transacciones, categorías y presupuestos. Mantener dentro de cada módulo sus componentes, servicios, hooks y estado. Usar custom hooks para encapsular lógica y consultas a la API.
- Construir la interfaz con componentes de Material UI y aplicar CSS personalizado con alcance limitado a cada vista o componente. Centralizar los temas claro y oscuro en MUI. Priorizar las vistas móviles y verificar la adaptación a pantallas de escritorio.
- `backend/` contiene Express y Prisma. Usar una API REST con validación de entrada, gestión centralizada de errores, JWT y documentación Swagger/OpenAPI. Actualizar el contrato al cambiar métodos, campos, estados o autenticación.
- PostgreSQL conserva usuarios, categorías, transacciones y presupuestos en un modelo normalizado con llaves foráneas y migraciones versionadas. Mantener la integridad entre las entidades asociadas a cada usuario.
- El frontend se despliega en Vercel y el backend en Render con PostgreSQL administrado. La PWA incorpora manifiesto con íconos, colores y modo independiente, y un service worker para recursos estáticos.
- Consulta los [requisitos del proyecto](REQUIREMENTS.md) y el [calendario y flujo de ramas](CONTRIBUTING.md) antes de modificar un módulo.

## Criterios de revisión de código

1. Comprueba en la API que cada operación sobre transacciones, categorías, presupuestos y perfil limite el acceso al usuario autenticado. Verifica también los identificadores de las entidades vinculadas al crear o editar un registro.
2. Revisa que los cambios de sesión validen credenciales y expiración en el servidor. Excluye del repositorio y de los registros los tokens, contraseñas, archivos de entorno y datos financieros personales. Usa datos ficticios en demostraciones y pruebas.
3. Comprueba los movimientos y los cálculos mensuales con importes decimales exactos. Contrasta ingresos, egresos, balance y progreso del presupuesto con una suma manual y con casos al inicio y al cierre del mes.
4. Verifica que los filtros por fecha, tipo, categoría y texto se puedan combinar y que la interfaz contemple carga, error y listas vacías. Comprueba visualmente los flujos críticos en móvil y escritorio y en ambos temas.
5. Comprueba que el service worker limite la caché persistente a los recursos estáticos previstos y que las respuestas privadas de la API queden fuera de esa caché. Verifica la instalación y el arranque desde la URL de producción.
6. Antes de integrar un PR, verifica que sus cambios correspondan al hito, que las migraciones se puedan aplicar a una base de pruebas y que la evidencia corresponda al comportamiento modificado.

[Guía del Taller 4](https://app.notion.com/p/Taller-4-Desarrollo-backend-y-frontend-DB-Github-Deploy-42977e4d98fb80f3afb6fa7e2cc4c4cf)
