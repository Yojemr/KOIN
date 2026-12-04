import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const notFound = (_req, _res, next) =>
  next(new AppError(404, 'NOT_FOUND', 'Ruta no encontrada'));

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Error interno del servidor';
  let details;

  if (err instanceof AppError) {
    ({ status, code, message, details } = err);
  } else if (err instanceof ZodError) {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Datos de entrada inválidos';
    details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'El cuerpo no es un JSON válido';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'El cuerpo es demasiado grande';
  } else if (err?.code === 'P2002') {
    status = 409;
    code = 'CONFLICT';
    message = 'Ya existe un registro con esos datos';
  } else if (err?.code === 'P2025') {
    status = 404;
    code = 'NOT_FOUND';
    message = 'Registro no encontrado';
  } else if (err?.code === 'P2003') {
    status = 409;
    code = 'CONFLICT';
    message = 'La operación viola una relación con otro registro';
  }

  if (status >= 500) console.error(err); // sin datos del usuario en el log

  res.status(status).json({ error: { code, message, ...(details && { details }) } });
}
