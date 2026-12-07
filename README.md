# KOIN

Administrador web de finanzas personales para registrar ingresos y gastos, organizar movimientos por categoría y controlar presupuestos mensuales.
Proyecto desarrollado como parte del Taller 4 del programa de Análisis y Desarrollo de Software (ADSO) del SENA.

[Instalación local](#instalación-local) · [API REST](#api-rest) · [Pruebas](#pruebas) · [Despliegue](#despliegue)

## Integrantes
| Integrante | GitHub |
| --- | --- |
| Juan Esteban Maya Rodríguez | [Yojemr](https://github.com/Yojemr) |
| Carlos Arturo Narváez Zambrano | [22CarlosNarvaez](https://github.com/22CarlosNarvaez) |
| John David Díaz Correa | [johndaviddiax-ai](https://github.com/johndaviddiax-ai) |
| Kevin Alejandro Osorio Parra | [kevin28052018y-afk](https://github.com/kevin28052018y-afk) |
| Joan Stiven Rios Valderrama | [joanstvn](https://github.com/joanstvn) |
## Servicios desplegados
| Servicio | Plataforma | Acceso |
| --- | --- | --- |
| API REST de desarrollo | Render | [KOIN API](https://koin-api-dev.onrender.com/api/v1) |
| Documentación interactiva | Swagger | [Swagger UI](https://koin-api-dev.onrender.com/docs/) |
| Especificación de la API | OpenAPI | [OpenAPI JSON](https://koin-api-dev.onrender.com/openapi.json) |
| Estado del servicio | Render | [Health Check](https://koin-api-dev.onrender.com/health) |
| Base de datos | Neon · PostgreSQL | Acceso privado |
| Frontend | Vercel | Pendiente de despliegue |
El entorno de desarrollo de la API utiliza Render y una instancia PostgreSQL administrada mediante Neon. Las credenciales de conexión y las claves de autenticación se gestionan mediante variables de entorno.
## Alcance del taller
- Registro, inicio de sesión con JWT, persistencia de sesión y perfil con moneda y presupuesto base.
- Panel mensual con balance, indicadores de ingresos y egresos y gráficos por categoría.
- Listado paginado, creación, edición y eliminación de transacciones con fecha, monto, descripción, tipo y categoría.
- Filtros por fechas, tipo y categoría, con búsqueda por texto.
- Resumen y exportación CSV de los movimientos de la página visible.
- Categorías personalizadas, selección del mes de presupuesto y alertas visuales al superar el límite.
- Interfaz web adaptable.
- Instalación como PWA en dispositivos compatibles.
## Estado del desarrollo
| Funcionalidad | Estado |
| --- | --- |
| Arquitectura inicial | Implementada |
| Modelo relacional y migraciones | Implementado |
| API de autenticación y usuarios | Implementada |
| API de categorías | Implementada |
| API de transacciones y filtros | Implementada |
| Documentación Swagger/OpenAPI | Implementada |
| Integración continua | Configurada |
| Backend en Render | Desplegado |
| PostgreSQL en Neon | Configurado |
| Interfaces de usuario | Dashboard, autenticación, perfil, transacciones, categorías y presupuestos implementados en el frontend |
| Presupuestos y alertas | CRUD de API y vistas con consumo mensual implementados |
| Dashboard mensual | API y resumen visual mensual implementados |
| PWA | Manifiesto, íconos y service worker para recursos estáticos. Instalación desde el frontend público pendiente de verificación |
| Despliegue del frontend | Pendiente de configurar y publicar en Vercel |
| Recuperación de contraseña | Pantalla disponible con el envío deshabilitado |
## Arquitectura
| Componente | Tecnología | Ubicación |
| --- | --- | --- |
| Interfaz | React, Vite, HTML semántico, CSS puro y custom hooks | `frontend/` · Vercel |
| API REST | Node.js, Express, JWT y Swagger/OpenAPI | `backend/` · Render |
| Datos | PostgreSQL y Prisma ORM | Neon |
| Integración continua | GitHub Actions | `.github/workflows/` |
| Control de versiones | Git y GitHub | `main`, `develop` y `feature/*` |
El frontend consume la API REST mediante un cliente HTTP compartido. Express valida las solicitudes, controla el acceso a los recursos mediante JWT y utiliza Prisma ORM para consultar y modificar los registros almacenados en PostgreSQL.
### Estructura del proyecto
```text
KOIN/
├── .github/
│   └── workflows/
├── frontend/
│   ├── src/
│   │   ├── features/
│   │   │   ├── landing/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── transactions/
│   │   │   ├── categories/
│   │   │   ├── admin/
│   │   │   └── budgets/
│   │   └── shared/
│   │       └── api/
│   ├── public/
│   │   ├── icons/
│   │   ├── manifest.webmanifest
│   │   └── service-worker.js
│   └── .env.example
├── backend/
│   ├── src/
│   │   └── modules/
│   │       ├── auth/
│   │       ├── users/
│   │       ├── categories/
│   │       ├── transactions/
│   │       ├── budgets/
│   │       └── dashboard/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── test/
│   └── .env.example
├── docs/
│   └── api-contract.md
├── AGENTS.md
├── CONTRIBUTING.md
├── REQUIREMENTS.md
└── README.md
```
## Modelo relacional
El modelo de datos utiliza PostgreSQL y Prisma ORM. Está compuesto por cuatro entidades principales: usuarios, categorías, transacciones y presupuestos.
```mermaid
erDiagram
    USERS ||--o{ CATEGORIES : crea
    USERS ||--o{ TRANSACTIONS : registra
    USERS ||--o{ BUDGETS : define
    CATEGORIES ||--o{ TRANSACTIONS : clasifica
    CATEGORIES ||--o{ BUDGETS : organiza
    USERS {
        uuid id PK
        varchar email UK
        varchar name
        text password_hash
        char currency
        decimal base_budget
        enum role
        timestamptz created_at
        timestamptz updated_at
    }
    CATEGORIES {
        uuid id PK
        uuid user_id FK
        varchar name
        timestamptz created_at
        timestamptz updated_at
    }
    TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        uuid category_id FK
        enum type
        decimal amount
        varchar description
        date date
        timestamptz created_at
        timestamptz updated_at
    }
    BUDGETS {
        uuid id PK
        uuid user_id FK
        uuid category_id FK
        date month
        decimal amount_limit
        timestamptz created_at
        timestamptz updated_at
    }
```
Cada movimiento y presupuesto pertenece a un usuario y se vincula con una categoría del mismo usuario. El perfil conserva la moneda y el presupuesto base.
El rol inicial de las cuentas nuevas es `USER`. Las operaciones administrativas requieren el rol `ADMIN`.
El modelo incorpora las siguientes restricciones:
- Identificadores únicos mediante UUID.
- Correo electrónico único por usuario.
- Nombres de categorías únicos dentro de cada usuario.
- Claves foráneas compuestas que garantizan la pertenencia de las categorías al propietario de cada movimiento o presupuesto.
- Un único presupuesto por combinación de usuario, categoría y mes.
- Importes monetarios almacenados mediante `DECIMAL(19,4)` para conservar su precisión.
- Clasificación de las transacciones mediante los tipos `INCOME` y `EXPENSE`.
El esquema y las migraciones se encuentran en [`backend/prisma/`](backend/prisma/).
## API REST
La API utiliza el prefijo `/api/v1`. Los recursos privados requieren un token JWT válido mediante el encabezado:
```http
Authorization: Bearer <token>
```
### Endpoints disponibles
| Método | Ruta | Descripción | Autenticación |
| --- | --- | --- | --- |
| GET | `/health` | Estado de la API y conexión a PostgreSQL | No |
| GET | `/api/v1` | Información de la API | No |
| POST | `/api/v1/auth/register` | Registrar usuario | No |
| POST | `/api/v1/auth/login` | Iniciar sesión | No |
| GET | `/api/v1/users/me` | Consultar perfil | JWT |
| PATCH | `/api/v1/users/me` | Actualizar perfil | JWT |
| DELETE | `/api/v1/users/me` | Eliminar cuenta | JWT |
| GET | `/api/v1/categories` | Listar categorías | JWT |
| POST | `/api/v1/categories` | Crear categoría | JWT |
| GET | `/api/v1/categories/{id}` | Consultar categoría | JWT |
| PATCH | `/api/v1/categories/{id}` | Actualizar categoría | JWT |
| DELETE | `/api/v1/categories/{id}` | Eliminar categoría | JWT |
| GET | `/api/v1/transactions` | Listar y filtrar movimientos | JWT |
| POST | `/api/v1/transactions` | Crear movimiento | JWT |
| GET | `/api/v1/transactions/{id}` | Consultar movimiento | JWT |
| PATCH | `/api/v1/transactions/{id}` | Actualizar movimiento | JWT |
| DELETE | `/api/v1/transactions/{id}` | Eliminar movimiento | JWT |
| GET | `/api/v1/budgets?month=YYYY-MM` | Consultar límites y consumo mensual | JWT |
| POST | `/api/v1/budgets` | Crear límite mensual por categoría | JWT |
| GET | `/api/v1/budgets/{id}` | Consultar un presupuesto y su consumo | JWT |
| PATCH, DELETE | `/api/v1/budgets/{id}` | Actualizar o eliminar un límite | JWT |
| GET | `/api/v1/dashboard?month=YYYY-MM` | Consultar balance, categorías y presupuestos del mes | JWT |
| GET | `/api/v1/admin/users` | Consultar usuarios y roles | JWT · ADMIN |
| PATCH | `/api/v1/admin/users/{id}/role` | Cambiar el rol de un usuario | JWT · ADMIN |
Las estructuras de solicitud, respuestas, parámetros, validaciones y códigos de error se encuentran en el [contrato de la API](docs/api-contract.md) y en la [documentación Swagger](https://koin-api-dev.onrender.com/docs/).
### Seguridad
- Hashing de contraseñas mediante `scrypt`.
- Autenticación mediante tokens JWT firmados con HS256.
- Validación de la vigencia, emisor y audiencia de los tokens.
- Validación de los datos recibidos.
- Control de acceso a los registros de cada usuario.
- Roles `USER` y `ADMIN`; las rutas de administración requieren `ADMIN`.
- Manejo centralizado de errores.
- Configuración de orígenes autorizados mediante CORS.
- Exclusión de archivos de entorno y credenciales reales del control de versiones.
## Instalación local

Se requiere Node.js 24.x y pnpm 11.25.0. Para ejecutar el backend local también se requiere una base PostgreSQL de desarrollo. Para trabajar solo en la interfaz, clona el repositorio y sigue la sección [Frontend conectado a una API](#frontend-conectado-a-una-api).

### Clonar el repositorio
```sh
git clone https://github.com/Yojemr/KOIN.git
cd KOIN
git switch develop
```
### Backend
Crea `backend/.env` a partir de `backend/.env.example` y configura `DATABASE_URL` con tu base PostgreSQL de desarrollo.
Genera una clave JWT independiente para el entorno correspondiente:
```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```
Asigna el valor generado a `JWT_SECRET` en el archivo `.env`.
Desde `backend/`:
```sh
pnpm install --frozen-lockfile
pnpm exec prisma migrate deploy
pnpm db:generate
pnpm dev
```
La API estará disponible en:
- API: http://127.0.0.1:3000/api/v1
- Swagger: http://127.0.0.1:3000/docs/
- OpenAPI: http://127.0.0.1:3000/openapi.json
- Health Check: http://127.0.0.1:3000/health
Una respuesta `200` en `/health` confirma que la API puede realizar una consulta a PostgreSQL. Si se pierde la conexión durante la ejecución, la ruta responde con un código `503`.
### Frontend conectado a una API
Crea `frontend/.env` a partir de `frontend/.env.example`.
Para utilizar el backend local:
```env
VITE_API_BASE_URL=http://127.0.0.1:3000
```
Para utilizar el backend desplegado:
```env
VITE_API_BASE_URL=https://koin-api-dev.onrender.com
```
Para usar Render, el origen desde el que abres Vite debe estar autorizado en `CORS_ORIGINS`. Con el backend local y sin configurar esa variable, KOIN admite los orígenes de Vite en el puerto 5173.
Desde `frontend/`:
```sh
pnpm install --frozen-lockfile
pnpm dev
```
Abre http://localhost:5173 para acceder a la aplicación.
El cliente HTTP común se encuentra en `frontend/src/shared/api/client.js`.
## Variables de entorno
### Backend
| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL. |
| `DIRECT_URL` | Conexión directa opcional utilizada por Prisma CLI cuando se trabaja con un agrupador de conexiones. |
| `SHADOW_DATABASE_URL` | Base auxiliar independiente para migraciones de desarrollo, cuando el proveedor la requiera. |
| `JWT_SECRET` | Clave privada de al menos 32 caracteres para firmar los tokens. |
| `JWT_EXPIRES_IN` | Vigencia de los tokens. Por defecto, `7d`. |
| `HOST` | Dirección de escucha del servidor. |
| `PORT` | Puerto de la API. Por defecto, `3000`. |
| `NODE_ENV` | Entorno de ejecución. |
| `CORS_ORIGINS` | Lista de orígenes autorizados, separados por comas. |
| `TEST_DATABASE_URL` | Conexión local a una base exclusiva de pruebas, con un nombre terminado en `_test`. |
En desarrollo local se admiten por defecto los orígenes `http://localhost:5173` y `http://127.0.0.1:5173` cuando no se configura `CORS_ORIGINS` y `NODE_ENV` no es `production`.
### Frontend
| Variable | Descripción |
| --- | --- |
| `VITE_API_BASE_URL` | URL base del backend que consume la aplicación. |
Los archivos `.env.example` sirven como referencia para la configuración. Los archivos `.env`, las contraseñas, las claves JWT y las cadenas de conexión reales no deben incorporarse al repositorio.
## Despliegue
### Backend — Render
El entorno de desarrollo utiliza Render como plataforma de alojamiento de la API.
URL: https://koin-api-dev.onrender.com/
Configuración de referencia:
| Parámetro | Valor |
| --- | --- |
| Rama | `develop` |
| Root Directory | `backend` |
| Runtime | Node.js 24.x |
| Build Command | `pnpm install --frozen-lockfile && pnpm db:generate` |
| Start Command | `pnpm start` |
| Health Check Path | `/health` |
| Host | `0.0.0.0` |
Las variables de entorno se configuran desde el panel de administración de Render. El puerto de escucha debe corresponder al asignado por la plataforma.
La generación del cliente Prisma no aplica las migraciones. Estas deben ejecutarse de forma controlada contra la base correspondiente:
```sh
pnpm exec prisma migrate deploy
```
### Base de datos — Neon
PostgreSQL se administra mediante Neon. La API puede utilizar una conexión agrupada mediante `DATABASE_URL`, mientras que Prisma CLI puede utilizar una conexión directa mediante `DIRECT_URL`.
Las modificaciones al esquema y las migraciones se coordinan con el líder del proyecto para mantener la consistencia entre el código y la base de datos.
### Frontend — Vercel
La compilación se ejecuta desde `frontend/` con `pnpm build` y genera `frontend/dist/`. Configura `VITE_API_BASE_URL` con la URL base de Render y autoriza el origen público en `CORS_ORIGINS` del backend.

La verificación de publicación incluye abrir el frontend por HTTPS, iniciar sesión, consultar movimientos y comprobar la instalación de la PWA. El service worker almacena recursos estáticos del mismo origen. Las respuestas de la API quedan fuera de su caché.
## Pruebas
Las pruebas unitarias cubren validaciones, contraseñas, JWT y el comportamiento de la API. Las pruebas de integración verifican las operaciones contra una instancia PostgreSQL.
Desde `backend/`:
```sh
pnpm db:validate
pnpm db:generate
pnpm test
```
Las pruebas de integración aplican migraciones y vacían las tablas de KOIN en la base de pruebas. Configura `TEST_DATABASE_URL` con una URL de PostgreSQL local sin parámetros de conexión y un nombre exclusivo terminado en `_test`, por ejemplo `postgresql://koin_user:your_password@127.0.0.1:5432/koin_test`. El nombre debe ser distinto al de las bases configuradas en `DATABASE_URL` y `DIRECT_URL`. Las migraciones de prueba usan únicamente `TEST_DATABASE_URL`.
Sin `TEST_DATABASE_URL`, las pruebas de integración se omiten y el resto de la suite se ejecuta con normalidad.
Para probar los cálculos monetarios y verificar la compilación del frontend, desde `frontend/`:
```sh
node --test
pnpm build
```
GitHub Actions ejecuta las comprobaciones correspondientes al backend y al frontend durante las revisiones de Pull Requests hacia `develop` y `main`, utilizando una instancia PostgreSQL independiente para las pruebas.
## Trabajo en equipo
El proyecto utiliza un flujo de desarrollo colaborativo basado en ramas y Pull Requests.
| Rama | Propósito |
| --- | --- |
| `main` | Versiones consolidadas del proyecto. |
| `develop` | Integración de funcionalidades. |
| `feature/*` | Desarrollo independiente de módulos y funcionalidades. |
Los cambios deben ser revisados antes de integrarse mediante Squash and merge, siguiendo las disposiciones establecidas en la guía de contribución.
### Hitos del proyecto
| Fecha | Hito |
| --- | --- |
| 01/12/2026 | `feat(setup): inicializar arquitectura de KOIN` |
| 03/12/2026 | `feat(api): integrar modelo relacional y API` |
| 04/12/2026 | `feat(frontend): integrar módulos y dashboard` |
| 07/12/2026 | `feat(release): publicar KOIN como PWA` |
El historial de commits y Pull Requests documenta el cumplimiento y las contribuciones correspondientes a cada hito.
### Documentación del proyecto
- [Requisitos funcionales, técnicos y de entrega](REQUIREMENTS.md).
- [Contrato de la API](docs/api-contract.md).
- [Flujo de contribución y calendario de entregas](CONTRIBUTING.md).
- [Guía para agentes y criterios de revisión](AGENTS.md).
- [Guía del Taller 4](https://app.notion.com/p/Taller-4-Desarrollo-backend-y-frontend-DB-Github-Deploy-42977e4d98fb80f3afb6fa7e2cc4c4cf).
