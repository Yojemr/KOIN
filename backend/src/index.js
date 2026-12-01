import { PrismaPg } from '@prisma/adapter-pg';
import express from 'express';
import { PrismaClient } from './generated/prisma/client.ts';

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

const adapter = new PrismaPg({
  connectionString: DATABASE_URL,
  connectionTimeoutMillis: 5000,
  query_timeout: 5000,
});
const prisma = new PrismaClient({ adapter });
const app = express();
app.disable('x-powered-by');

app.get('/health', async (_request, response) => {
  response.set('Cache-Control', 'no-store');

  try {
    await prisma.$queryRaw`SELECT 1`;
    response.json({ status: 'ok', database: 'connected' });
  } catch {
    response.status(503).json({ status: 'unavailable', database: 'unreachable' });
  }
});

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
