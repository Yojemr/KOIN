# Requisitos de KOIN

KOIN administra ingresos, gastos y presupuestos mensuales de finanzas personales.

## Requisitos funcionales

| Módulo | Requisito |
| --- | --- |
| Autenticación y perfil | Registrar usuarios, iniciar sesión con JWT, conservar la sesión y configurar la moneda y el presupuesto base. |
| Panel mensual | Mostrar ingresos, egresos, balance, indicadores y gráficos comparativos por categoría. |
| Transacciones | Crear, consultar, editar y eliminar ingresos y gastos con fecha, monto, descripción, tipo y categoría. |
| Filtros y búsqueda | Combinar rango de fechas, tipo, categoría y búsqueda por texto en el listado de movimientos. |
| Categorías y presupuestos | Crear categorías propias, fijar límites de gasto por mes y mostrar una alerta al rebasarlos. |

## Requisitos técnicos

| Área | Requisito |
| --- | --- |
| Frontend | React con Vite y arquitectura por módulos. Usar hooks de React y custom hooks para encapsular la lógica y el consumo de la API. |
| Interfaz | Material UI como biblioteca de componentes y CSS personalizado para los ajustes visuales de KOIN. Mantener el diseño adaptable desde móvil y los temas claro y oscuro en el sistema de temas de MUI. |
| Backend | API REST en Node.js con Express, validación de entradas, manejo centralizado de errores, autenticación JWT y documentación interactiva con Swagger/OpenAPI. |
| Base de datos | PostgreSQL con Prisma ORM y migraciones versionadas. El modelo normalizado incluye `users`, `categories`, `transactions` y `budgets`, con claves foráneas y acceso limitado al usuario autenticado. |
| PWA | Manifiesto con íconos, colores y modo independiente. Service worker para caché de recursos estáticos e instalación verificable en dispositivos compatibles. |
| Despliegue | Frontend en Vercel, API en Render y base de datos PostgreSQL administrada. Configurar los valores de cada entorno y almacenar las credenciales en el servidor. |

## Dependencias de la estructura

| Servicio | Paquetes base |
| --- | --- |
| Frontend | `react`, `react-dom`, `vite`, `@mui/material`, `@emotion/react` y `@emotion/styled`. |
| Backend | `express`, `@prisma/client`, CLI `prisma` y el adaptador PostgreSQL compatible con la versión del ORM. La API incorpora bibliotecas para JWT, validación y Swagger/OpenAPI. |

Cada servicio declara sus dependencias y sus scripts en su propio `package.json`. Versiona los archivos de bloqueo y registra las variables de entorno necesarias como ejemplos sin credenciales.

## Entrega

- Repositorio público con ramas `main`, `develop` y `feature/*`, además de evidencia de los hitos del 1, 3, 4 y 7 de diciembre de 2026.
- README con integrantes, descripción, diagrama entidad-relación, instalación local, variables de entorno y enlaces de producción.
- Frontend instalable y responsivo en Vercel. API en Render con documentación interactiva accesible.
- Exposición presencial el 7 de diciembre, de hasta 20 minutos.

[Guía del Taller 4](https://app.notion.com/p/Taller-4-Desarrollo-backend-y-frontend-DB-Github-Deploy-42977e4d98fb80f3afb6fa7e2cc4c4cf) · [Instalación de Material UI](https://mui.com/material-ui/getting-started/installation/) · [PostgreSQL con Prisma](https://www.prisma.io/docs/orm/overview/databases/postgresql)
