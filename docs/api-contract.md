# Contrato de la API de KOIN
El contrato describe el intercambio de datos entre los módulos de React y Express. Los recursos de la aplicación usan el prefijo `/api/v1`. `GET /api/v1` identifica el servicio y `GET /health` comprueba su acceso a PostgreSQL. Swagger presenta las rutas implementadas en `/docs` y el esquema que las describe se publica en `/openapi.json`.
Los routers de los módulos se montan desde `backend/src/api.js` y se pasan a `createApp` en la opción `routes`. El cliente Prisma compartido está disponible mediante `request.app.locals.prisma`. Los errores de dominio usan `HttpError` y el cliente HTTP del frontend recibe el JWT mediante la opción `token` de cada solicitud protegida.
## Rutas por módulo
| Módulo | Rutas bajo `/api/v1` | Comportamiento |
| --- | --- | --- |
| Autenticación | `POST /auth/register`, `POST /auth/login` | Registrar un usuario con su moneda base e iniciar su sesión con JWT. |
| Perfil | `GET`, `PATCH` y `DELETE /users/me` | Consultar, actualizar y eliminar la cuenta del usuario autenticado. |
| Categorías | `GET` y `POST /categories`, `GET`, `PATCH` y `DELETE /categories/{id}` | Administrar categorías propias. La eliminación de una categoría vinculada devuelve `409`. |
| Transacciones | `GET` y `POST /transactions`, `GET`, `PATCH` y `DELETE /transactions/{id}` | Administrar ingresos y gastos. El listado acepta `from`, `to`, `type`, `categoryId` y `q` para buscar en la descripción. Los filtros se combinan y las fechas límite se incluyen. |
| Presupuestos | `GET` y `POST /budgets`, `GET`, `PATCH` y `DELETE /budgets/{id}` | CRUD de límites propios. `GET /budgets?month=YYYY-MM` filtra el mes y devuelve `amountLimit`, `consumed`, `remaining` y `overLimit`. Un conflicto único por categoría y mes responde `409`. |
| Dashboard | `GET /dashboard?month=YYYY-MM` | Devuelve ingresos, egresos, balance, totales por categoría y consumo de los presupuestos del mes. Si se omite `month`, usa el mes actual. |
| Administración | `GET /admin/users`, `PATCH /admin/users/{id}/role` | Requiere rol `ADMIN`; lista usuarios sin credenciales y permite asignar `USER` o `ADMIN`. No permite retirar el último rol de administrador. |
## Identidad y datos
- Las rutas protegidas reciben el JWT en `Authorization: Bearer <token>`. La identidad verificada por el servidor determina el propietario de las consultas y escrituras. Las respuestas de perfil y autenticación excluyen el hash de la contraseña.
- Los identificadores son cadenas UUID. `userId` se obtiene de la sesión y `categoryId` debe corresponder a una categoría del usuario autenticado.
- Las fechas de los movimientos se intercambian como `YYYY-MM-DD`. Los meses se intercambian como `YYYY-MM` y se guardan en PostgreSQL con el primer día de cada mes.
- Los importes de entrada y salida son cadenas decimales con hasta cuatro cifras fraccionarias. `amount` es positivo y `type` admite `INCOME` y `EXPENSE`. Los límites y el presupuesto base admiten cero. El presupuesto base puede quedar sin definir.
- La moneda se guarda en el perfil como un código ISO 4217 de tres letras. Las transacciones y los presupuestos usan la moneda base de su propietario. Cambiarla después de registrar importes requiere un proceso explícito de conversión. La actualización ordinaria del perfil devuelve `409` si ese cambio alteraría el significado de valores existentes.
- El consumo mensual de un presupuesto suma los egresos de su categoría durante el mes. Se considera excedido cuando el consumo es mayor que el límite. El balance mensual se calcula como ingresos menos egresos.
El endpoint de presupuestos responde `{ "data": Budget[] }`. Cada presupuesto incluye su categoría, el mes `YYYY-MM`, el límite, el consumo de egresos, el saldo restante y el indicador `overLimit`. La creación exige `categoryId`, `month` y `amountLimit`; la actualización acepta uno o más de esos campos. El límite admite cero y hasta cuatro decimales.
El dashboard responde `{ "data": { "month", "income", "expense", "balance", "categories", "budgets" } }`. Los importes se serializan como cadenas decimales exactas. `categories` incluye categorías con actividad en el mes; `budgets` usa el mismo formato del listado de presupuestos.
Las respuestas de perfil y categoría devuelven el recurso bajo `data`. El
listado de categorías devuelve `data` como arreglo. Crear y editar una
categoría recibe `name`, con hasta 100 caracteres. Actualizar el perfil admite
`name`, `currency` y `baseBudget`; los demás campos se rechazan. Las
eliminaciones exitosas devuelven `204`. La eliminación de una cuenta elimina sus
propios movimientos, presupuestos y categorías en la misma transacción.
Ejemplo de creación de un movimiento ficticio.
```json
{
  "type": "EXPENSE",
  "amount": "35000.00",
  "date": "2026-12-03",
  "description": "Mercado",
  "categoryId": "f85e154b-641c-4bcd-81dc-ee45dd91a4de"
}
```
## Contrato del módulo de transacciones
Todas las rutas de `/transactions` requieren `Authorization: Bearer <token>` y responden con `Cache-Control: no-store`. La categoría indicada debe pertenecer al usuario autenticado; de lo contrario la API responde `422` con el código `CATEGORY_NOT_FOUND`. Los movimientos de otro usuario responden `404` con `TRANSACTION_NOT_FOUND` para no revelar su existencia.
### Crear y actualizar
`POST /transactions` exige `type`, `amount`, `description`, `date` y `categoryId`. `PATCH /transactions/{id}` acepta uno o más de esos campos y rechaza un cuerpo vacío. Los campos desconocidos se rechazan para detectar errores de escritura.
| Campo | Regla |
| --- | --- |
| `type` | `INCOME` o `EXPENSE`, en mayúsculas. |
| `amount` | Cadena decimal positiva, sin signo, con hasta 15 cifras enteras y 4 fraccionarias. No admite ceros a la izquierda, coma decimal ni notación científica. |
| `description` | Texto recortado de 1 a 300 caracteres, sin caracteres de control. |
| `date` | Fecha de calendario válida en formato `YYYY-MM-DD`, entre 1900 y 2100. |
| `categoryId` | UUID de una categoría del usuario autenticado. |
La creación responde `201` con `Location` y el cuerpo `{ "data": Transaction }`. La actualización responde `200` con el mismo formato.
```json
{
  "data": {
    "id": "5c1f3d5e-6a7b-4c8d-9e0f-1a2b3c4d5e6f",
    "type": "EXPENSE",
    "amount": "35000",
    "description": "Mercado",
    "date": "2026-12-03",
    "category": {
      "id": "f85e154b-641c-4bcd-81dc-ee45dd91a4de",
      "name": "Comida"
    },
    "createdAt": "2026-12-03T15:04:05.000Z",
    "updatedAt": "2026-12-03T15:04:05.000Z"
  }
}
```
### Listar
`GET /transactions` combina los filtros `from`, `to`, `type`, `categoryId` y `q`. Las fechas `from` y `to` se incluyen y `q` busca en la descripción sin distinguir mayúsculas. Los filtros vacíos se ignoran. La respuesta se ordena por fecha descendente y se pagina con `page` (desde 1) y `limit` (1 a 100, predeterminado 20).
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```
Si `from` es posterior a `to`, o si un filtro no cumple su formato, la API responde `422` con `VALIDATION_ERROR` y la lista de campos en `error.details`.
### Consultar y eliminar
`GET /transactions/{id}` responde `200` con `{ "data": Transaction }`. `DELETE /transactions/{id}` responde `204` sin cuerpo. En ambos casos un identificador con formato inválido devuelve `422`, uno inexistente o ajeno devuelve `404`.
## Respuestas y errores
| Estado | Uso |
| --- | --- |
| `200` | Consulta, actualización o inicio de sesión exitosos. |
| `201` | Recurso creado. |
| `204` | Recurso eliminado. Cuerpo vacío. |
| `400` | Solicitud mal formada. |
| `401` | Credenciales o sesión inválidas. |
| `404` | Recurso inexistente o fuera del alcance del usuario autenticado. |
| `409` | Conflicto con el estado actual del recurso. |
| `413` | El cuerpo de la solicitud excede el tamaño admitido. |
| `415` | La solicitud usa una codificación incompatible. |
| `422` | Error de validación de los datos. |
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Revisa los datos enviados.",
    "details": [
      { "field": "amount", "message": "El importe debe ser mayor que cero." },
      { "field": "date", "message": "La fecha no es una fecha válida." }
    ]
  }
}
```
