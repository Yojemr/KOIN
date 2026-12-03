import { createApp } from './app.js';
import { createPrismaClient } from './database.js';

const { DATABASE_URL, HOST = '127.0.0.1', PORT = '3000' } = process.env;
const port = Number(PORT);

if (!DATABASE_URL) {
  console.error('Configura DATABASE_URL para iniciar la API.');
  process.exit(1);
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Configura PORT con un número entre 1 y 65535.');
  process.exit(1);
}

const defaultOrigins = process.env.NODE_ENV === 'production'
  ? ''
  : 'http://localhost:5173,http://127.0.0.1:5173';
const allowedOrigins = (process.env.CORS_ORIGINS ?? defaultOrigins)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const prisma = createPrismaClient(DATABASE_URL);
const app = createApp({ prisma, allowedOrigins });

try {
  await prisma.$queryRaw`SELECT 1`;
} catch {
  console.error('No se pudo conectar a PostgreSQL. Revisa la configuración de la base de datos.');
  await prisma.$disconnect();
  process.exit(1);
}

const server = app.listen(port, HOST);
server.once('listening', () => console.log(`KOIN API disponible en http://${HOST}:${port}`));
server.once('error', async (error) => {
  console.error(`La API no pudo abrir el puerto indicado (${error.code ?? 'error'}).`);
  await prisma.$disconnect();
  process.exitCode = 1;
});

function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
