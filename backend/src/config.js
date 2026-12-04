const {
  DATABASE_URL,
  JWT_SECRET,
  JWT_EXPIRES_IN = '1d',
  HOST = '127.0.0.1',
  PORT = '3000',
  CORS_ORIGIN = 'http://localhost:5173',
} = process.env;

const port = Number(PORT);

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!DATABASE_URL) fail('Configura DATABASE_URL para iniciar la API.');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  fail('Configura PORT con un número entre 1 y 65535.');
}
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  fail('Configura JWT_SECRET con al menos 32 caracteres.');
}

export const config = {
  databaseUrl: DATABASE_URL,
  jwtSecret: JWT_SECRET,
  jwtExpiresIn: JWT_EXPIRES_IN,
  host: HOST,
  port,
  corsOrigins: CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean),
};
