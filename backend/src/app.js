import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { handleHttpError, HttpError } from './http-errors.js';
import openApi from './openapi.json' with { type: 'json' };

export function createApp({ prisma, allowedOrigins = [], routes = express.Router() }) {
  const app = express();
  const origins = new Set(allowedOrigins);
  app.disable('x-powered-by');
  app.locals.prisma = prisma;

  app.use(cors({
    origin(origin, respond) {
      respond(null, origins.has(origin));
    },
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  }));

  app.get('/health', async (_request, response) => {
    response.set('Cache-Control', 'no-store');

    try {
      await prisma.$queryRaw`SELECT 1`;
      response.json({ status: 'ok', database: 'connected' });
    } catch {
      response.status(503).json({ status: 'unavailable', database: 'unreachable' });
    }
  });

  app.get('/openapi.json', (_request, response) => response.json(openApi));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(null, {
    swaggerOptions: { url: '/openapi.json', validatorUrl: null },
    customSiteTitle: 'KOIN API',
  }));

  app.use('/api/v1', (_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });
  app.get('/api/v1', (_request, response) => response.json({ name: 'KOIN API', version: 'v1' }));
  app.use('/api/v1', express.json({ limit: '64kb' }), routes);
  app.use((_request, _response, next) => {
    next(new HttpError(404, 'NOT_FOUND', 'La ruta solicitada no existe.'));
  });
  app.use(handleHttpError);

  return app;
}
