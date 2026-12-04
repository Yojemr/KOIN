import { app } from './app.js';
import { config } from './config.js';
import { prisma } from './lib/prisma.js';

try {
  await prisma.$queryRaw`SELECT 1`;
} catch {
  console.error('No se pudo conectar a PostgreSQL. Revisa la configuración de la base de datos.');
  await prisma.$disconnect();
  process.exit(1);
}

const server = app.listen(config.port, config.host);
server.once('listening', () =>
  console.log(`KOIN API disponible en http://${config.host}:${config.port} (docs en /docs)`),
);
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
