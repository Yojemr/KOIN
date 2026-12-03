export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function createApiClient(baseUrl) {
  const apiRoot = new URL('/api/v1/', baseUrl);

  return async function request(path = '', { method = 'GET', query, body, token, signal } = {}) {
    const url = new URL(path.replace(/^\//, ''), apiRoot);
    if (url.origin !== apiRoot.origin || !url.pathname.startsWith(apiRoot.pathname)) {
      throw new TypeError('La ruta debe pertenecer a la API de KOIN.');
    }

    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, value);
      }
    }

    const headers = new Headers({ Accept: 'application/json' });
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (body !== undefined) headers.set('Content-Type', 'application/json');

    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      credentials: 'omit',
      redirect: 'error',
    });

    if (response.status === 204) return null;

    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new ApiError(response.status, 'INVALID_RESPONSE', 'La API no devolvió JSON válido.');
    }

    if (!response.ok) {
      throw new ApiError(
        response.status,
        payload?.error?.code ?? 'HTTP_ERROR',
        payload?.error?.message ?? 'La solicitud no pudo completarse.',
      );
    }

    return payload;
  };
}

export const requestApi = createApiClient(
  import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:3000',
);
