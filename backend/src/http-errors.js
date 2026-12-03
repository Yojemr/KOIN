export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

export function handleHttpError(error, _request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  let failure = error;

  if (error?.type === 'entity.parse.failed') {
    failure = new HttpError(400, 'INVALID_JSON', 'El cuerpo de la solicitud debe ser JSON válido.');
  } else if (error?.type === 'entity.too.large') {
    failure = new HttpError(413, 'PAYLOAD_TOO_LARGE', 'El cuerpo de la solicitud es demasiado grande.');
  } else if (error?.status === 415) {
    failure = new HttpError(415, 'UNSUPPORTED_CONTENT', 'La codificación de la solicitud no es compatible.');
  } else if (!(error instanceof HttpError)) {
    failure = new HttpError(500, 'INTERNAL_ERROR', 'Ocurrió un error interno.');
    console.error('Error inesperado en la API de KOIN.');
  }

  const body = { code: failure.code, message: failure.message };
  if (failure.details !== undefined) {
    body.details = failure.details;
  }

  response.status(failure.status).json({ error: body });
}
