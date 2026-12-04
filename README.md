# KOIN

Administrador web de finanzas personales para registrar ingresos y gastos, organizar movimientos por categoría y controlar presupuestos mensuales.

## Alcance del taller

- Registro, inicio de sesión con JWT, persistencia de sesión y perfil con moneda y presupuesto base.
- Panel mensual con balance, indicadores de ingresos y egresos y gráficos por categoría.
- Listado, creación, edición y eliminación de transacciones con fecha, monto, descripción, tipo y categoría.
- Filtros por fechas, tipo y categoría, con búsqueda por texto.
- Categorías personalizadas, presupuestos mensuales y alertas visuales al superar el límite.
- Interfaz adaptable con temas claro y oscuro. Instalación como PWA en dispositivos compatibles.

## Arquitectura

| Componente | Tecnología | Ubicación |
| --- | --- | --- |
| Interfaz | React, Vite, Material UI, CSS personalizado y custom hooks | `frontend/` · Vercel |
| API REST | Node.js, Express, JWT y Swagger/OpenAPI | `backend/` · Render |
| Datos | PostgreSQL y Prisma ORM | PostgreSQL administrado en la entrega |

```text
frontend/src/features/
  auth/           Sesión y perfil
  dashboard/      Balance e indicadores
  transactions/   Movimientos, filtros y búsqueda
  categories/     Categorías personalizadas
  budgets/        Límites y alertas
backend/
  src/modules/    Routers, servicios y validaciones por módulo
  src/            API, validación compartida y acceso a datos
  prisma/         Esquema y migraciones
```

## Modelo relacional preliminar

```mermaid
erDiagram
    USERS ||--o{ CATEGORIES : crea
    USERS ||--o{ TRANSACTIONS : registra
    USERS ||--o{ BUDGETS : define
    CATEGORIES ||--o{ TRANSACTIONS : clasifica
    CATEGORIES ||--o{ BUDGETS : organiza
```

Cada movimiento y presupuesto pertenece a un usuario y se vincula con una categoría del mismo usuario. Los presupuestos se identifican por usuario, categoría y mes. El perfil conserva la moneda y el presupuesto base.

Los movimientos y presupuestos se expresan en la moneda base del usuario. PostgreSQL almacena los importes como decimales exactos y exige que la categoría y el registro financiero tengan el mismo propietario.

## Instalación local

Requiere Node.js 24, pnpm 11.25 y acceso a una base PostgreSQL. Crea `backend/.env` a partir de `backend/.env.example` y configura `DATABASE_URL` con la conexión a tu base. Define `JWT_SECRET` con al menos 32 caracteres; la API no arranca sin esa clave. `JWT_EXPIRES_IN` ajusta la vigencia de la sesión y `HOST` y `PORT` la dirección de escucha.

Desde `backend/`:

```sh
pnpm install --frozen-lockfile
pnpm exec prisma migrate deploy
pnpm db:generate
pnpm dev
```

`DATABASE_URL` conecta Express a PostgreSQL. `DIRECT_URL` permite usar una conexión directa para Prisma CLI cuando la aplicación usa un agrupador de conexiones. Si se usa `prisma migrate dev` y el proveedor requiere una base temporal explícita, `SHADOW_DATABASE_URL` apunta a una base auxiliar independiente.

Desde `frontend/`, en otra terminal:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre `http://localhost:5173` para ver la interfaz. El servidor expone [Swagger](http://127.0.0.1:3000/docs/), [OpenAPI](http://127.0.0.1:3000/openapi.json) y la [comprobación de salud](http://127.0.0.1:3000/health). Una respuesta `200` en `/health` confirma una consulta a PostgreSQL. Si se pierde la conexión durante la ejecución, la ruta responde `503`.

## Pruebas

Las pruebas unitarias no necesitan base de datos y cubren validaciones, contraseñas, JWT y el contrato del módulo de transacciones. Las pruebas de integración sí requieren una base PostgreSQL distinta de la de desarrollo, indicada en `TEST_DATABASE_URL`; el comando aplica las migraciones y reinicia las tablas de prueba.

```sh
# Desde backend/
pnpm test
TEST_DATABASE_URL=postgresql://koin_user:your_password@127.0.0.1:5432/koin_test pnpm test
```

Sin `TEST_DATABASE_URL`, las pruebas de integración se omiten y el resto de la suite se ejecuta con normalidad.

Si cambias la dirección del backend, configura `frontend/.env` a partir de `frontend/.env.example`. El cliente HTTP común se encuentra en `frontend/src/shared/api/client.js`. Define `CORS_ORIGINS` en el backend como una lista de orígenes separados por coma. En desarrollo se admiten por defecto `http://localhost:5173` y `http://127.0.0.1:5173`.

## Trabajo en equipo

- [Requisitos funcionales, técnicos y de entrega](REQUIREMENTS.md).
- [Contrato de la API](docs/api-contract.md).
- [Flujo de contribución y calendario de entregas](CONTRIBUTING.md).
- [Guía para agentes y criterios de revisión](AGENTS.md).

[Guía del Taller 4](https://app.notion.com/p/Taller-4-Desarrollo-backend-y-frontend-DB-Github-Deploy-42977e4d98fb80f3afb6fa7e2cc4c4cf)
