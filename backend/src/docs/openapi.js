const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ 'application/json': { schema } });
const secured = [{ bearerAuth: [] }];
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };

const errorResponse = (description) => ({ description, content: json(ref('Error')) });
const r400 = errorResponse('Datos de entrada inválidos');
const r401 = errorResponse('No autenticado o token inválido/expirado');
const r404 = errorResponse('No encontrado (o pertenece a otro usuario)');
const r409 = errorResponse('Conflicto');

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'KOIN API',
    version: '0.1.0',
    description: 'API REST de finanzas personales. Autenticación con JWT (Bearer).',
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Categories' },
    { name: 'Transactions' },
    { name: 'System' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { path: { type: 'string' }, message: { type: 'string' } },
                },
              },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          currency: { type: 'string', example: 'COP' },
          baseBudget: { type: 'string', nullable: true, example: '2500000.00' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: { token: { type: 'string' }, user: ref('User') },
      },
      RegisterInput: {
        type: 'object',
        required: ['email', 'name', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          name: { type: 'string', maxLength: 100 },
          password: { type: 'string', minLength: 8, maxLength: 72 },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } },
      },
      UserUpdate: {
        type: 'object',
        minProperties: 1,
        properties: {
          name: { type: 'string', maxLength: 100 },
          currency: { type: 'string', example: 'COP', description: 'Código ISO de 3 letras' },
          baseBudget: { type: 'string', nullable: true, example: '2500000.00' },
        },
      },
      Category: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          name: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CategoryInput: {
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string', maxLength: 50 } },
      },
      Transaction: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          type: { type: 'string', enum: ['INCOME', 'EXPENSE'] },
          amount: { type: 'string', example: '15000.50', description: 'Decimal exacto (2 decimales)' },
          description: { type: 'string' },
          date: { type: 'string', format: 'date-time' },
          categoryId: { type: 'integer' },
          category: {
            type: 'object',
            properties: { id: { type: 'integer' }, name: { type: 'string' } },
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      TransactionInput: {
        type: 'object',
        required: ['type', 'amount', 'description', 'date', 'categoryId'],
        properties: {
          type: { type: 'string', enum: ['INCOME', 'EXPENSE'] },
          amount: { type: 'string', example: '15000.50', description: 'Positivo, máx. 2 decimales (string o number)' },
          description: { type: 'string', maxLength: 200 },
          date: { type: 'string', example: '2026-12-03', description: 'YYYY-MM-DD o ISO 8601' },
          categoryId: { type: 'integer' },
        },
      },
      TransactionUpdate: {
        type: 'object',
        minProperties: 1,
        properties: {
          type: { type: 'string', enum: ['INCOME', 'EXPENSE'] },
          amount: { type: 'string', example: '15000.50' },
          description: { type: 'string', maxLength: 200 },
          date: { type: 'string', example: '2026-12-03' },
          categoryId: { type: 'integer' },
        },
      },
      TransactionList: {
        type: 'object',
        properties: {
          data: { type: 'array', items: ref('Transaction') },
          total: { type: 'integer' },
          limit: { type: 'integer' },
          offset: { type: 'integer' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Estado de la API y la base de datos',
        responses: { 200: { description: 'OK' }, 503: { description: 'Base de datos no disponible' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Registrar usuario (devuelve JWT)',
        requestBody: { required: true, content: json(ref('RegisterInput')) },
        responses: { 201: { description: 'Creado', content: json(ref('AuthResponse')) }, 400: r400, 409: r409 },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Iniciar sesión (devuelve JWT)',
        requestBody: { required: true, content: json(ref('LoginInput')) },
        responses: { 200: { description: 'OK', content: json(ref('AuthResponse')) }, 400: r400, 401: r401 },
      },
    },
    '/users/me': {
      get: {
        tags: ['Users'],
        summary: 'Perfil del usuario autenticado',
        security: secured,
        responses: { 200: { description: 'OK', content: json(ref('User')) }, 401: r401 },
      },
      patch: {
        tags: ['Users'],
        summary: 'Actualizar nombre, moneda o presupuesto base',
        security: secured,
        requestBody: { required: true, content: json(ref('UserUpdate')) },
        responses: { 200: { description: 'OK', content: json(ref('User')) }, 400: r400, 401: r401 },
      },
      delete: {
        tags: ['Users'],
        summary: 'Eliminar cuenta (borra también sus categorías y transacciones)',
        security: secured,
        responses: { 204: { description: 'Eliminado' }, 401: r401 },
      },
    },
    '/categories': {
      get: {
        tags: ['Categories'],
        summary: 'Listar categorías propias',
        security: secured,
        responses: {
          200: {
            description: 'OK',
            content: json({ type: 'object', properties: { data: { type: 'array', items: ref('Category') } } }),
          },
          401: r401,
        },
      },
      post: {
        tags: ['Categories'],
        summary: 'Crear categoría',
        security: secured,
        requestBody: { required: true, content: json(ref('CategoryInput')) },
        responses: { 201: { description: 'Creada', content: json(ref('Category')) }, 400: r400, 401: r401, 409: r409 },
      },
    },
    '/categories/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Categories'],
        summary: 'Obtener categoría',
        security: secured,
        responses: { 200: { description: 'OK', content: json(ref('Category')) }, 401: r401, 404: r404 },
      },
      patch: {
        tags: ['Categories'],
        summary: 'Renombrar categoría',
        security: secured,
        requestBody: { required: true, content: json(ref('CategoryInput')) },
        responses: { 200: { description: 'OK', content: json(ref('Category')) }, 400: r400, 401: r401, 404: r404, 409: r409 },
      },
      delete: {
        tags: ['Categories'],
        summary: 'Eliminar categoría (409 si tiene transacciones)',
        security: secured,
        responses: { 204: { description: 'Eliminada' }, 401: r401, 404: r404, 409: r409 },
      },
    },
    '/transactions': {
      get: {
        tags: ['Transactions'],
        summary: 'Listar transacciones con filtros combinables',
        security: secured,
        parameters: [
          { name: 'from', in: 'query', schema: { type: 'string' }, example: '2026-12-01' },
          { name: 'to', in: 'query', schema: { type: 'string' }, example: '2026-12-31', description: 'Solo fecha = inclusivo' },
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['INCOME', 'EXPENSE'] } },
          { name: 'categoryId', in: 'query', schema: { type: 'integer' } },
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Búsqueda en la descripción (sin distinguir mayúsculas)' },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 50, maximum: 200 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
        ],
        responses: { 200: { description: 'OK', content: json(ref('TransactionList')) }, 400: r400, 401: r401 },
      },
      post: {
        tags: ['Transactions'],
        summary: 'Crear transacción (la categoría debe ser del usuario)',
        security: secured,
        requestBody: { required: true, content: json(ref('TransactionInput')) },
        responses: { 201: { description: 'Creada', content: json(ref('Transaction')) }, 400: r400, 401: r401, 404: r404 },
      },
    },
    '/transactions/{id}': {
      parameters: [idParam],
      get: {
        tags: ['Transactions'],
        summary: 'Obtener transacción',
        security: secured,
        responses: { 200: { description: 'OK', content: json(ref('Transaction')) }, 401: r401, 404: r404 },
      },
      patch: {
        tags: ['Transactions'],
        summary: 'Editar transacción',
        security: secured,
        requestBody: { required: true, content: json(ref('TransactionUpdate')) },
        responses: { 200: { description: 'OK', content: json(ref('Transaction')) }, 400: r400, 401: r401, 404: r404 },
      },
      delete: {
        tags: ['Transactions'],
        summary: 'Eliminar transacción',
        security: secured,
        responses: { 204: { description: 'Eliminada' }, 401: r401, 404: r404 },
      },
    },
  },
};
