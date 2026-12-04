import { requestApi } from '../../shared/api/client.js';

/**
 * Servicio del módulo de autenticación.
 *
 * Centraliza las rutas del contrato (`docs/api-contract.md`) para que los
 * componentes y los hooks no conozcan URLs ni detalles de transporte.
 * El cliente HTTP compartido añade el token como `Authorization: Bearer`.
 */
export function createAuthService(request = requestApi) {
  return {
    /** POST /auth/register */
    async register({ name, email, password, currency, baseBudget }) {
      const payload = await request('auth/register', {
        method: 'POST',
        body: { name, email, password, currency, baseBudget },
      });
      return payload.data;
    },

    /** POST /auth/login */
    async login({ email, password }) {
      const payload = await request('auth/login', {
        method: 'POST',
        body: { email, password },
      });
      return payload.data;
    },

    /** GET /users/me */
    async getProfile(token) {
      const payload = await request('users/me', { token });
      return payload.data;
    },

    /** PATCH /users/me */
    async updateProfile(token, patch) {
      const payload = await request('users/me', {
        method: 'PATCH',
        token,
        body: patch,
      });
      return payload.data;
    },

    /** DELETE /users/me */
    async deleteAccount(token) {
      await request('users/me', { method: 'DELETE', token });
    },
  };
}

export const authService = createAuthService();
