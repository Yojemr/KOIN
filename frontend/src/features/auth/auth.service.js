import { requestApi } from '../../shared/api/client.js';
export function createAuthService(request = requestApi) {
  return {
    async register({ name, email, password, currency, baseBudget }) {
      const payload = await request('auth/register', {
        method: 'POST',
        body: { name, email, password, currency, baseBudget },
      });
      return payload.data;
    },
    async login({ email, password }) {
      const payload = await request('auth/login', {
        method: 'POST',
        body: { email, password },
      });
      return payload.data;
    },
    async getProfile(token) {
      const payload = await request('users/me', { token });
      return payload.data;
    },
    async updateProfile(token, patch) {
      const payload = await request('users/me', {
        method: 'PATCH',
        token,
        body: patch,
      });
      return payload.data;
    },
    async deleteAccount(token) {
      await request('users/me', { method: 'DELETE', token });
    },
  };
}
export const authService = createAuthService();
