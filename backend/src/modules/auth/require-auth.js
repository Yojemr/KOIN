import { HttpError } from '../../http-errors.js';
import { verifyToken } from './auth.service.js';
export function createRequireAuth({ secret }) {
  return async function requireAuth(request, response, next) {
    const header = request.get('authorization');
    try {
      if (!header) {
        throw new HttpError(401, 'AUTH_REQUIRED', 'Debes iniciar sesión para continuar.');
      }
      const match = /^Bearer ([^\s]+)$/i.exec(header.trim());
      if (!match) {
        throw new HttpError(401, 'INVALID_TOKEN', 'La cabecera Authorization debe usar el esquema Bearer.');
      }
      const payload = await verifyToken(match[1], { secret });
      const user = await request.app.locals.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, role: true },
      });
      if (!user) {
        throw new HttpError(401, 'INVALID_TOKEN', 'La sesión no es válida o ha expirado.');
      }
      request.user = { id: user.id, role: user.role };
      next();
    } catch (error) {
      response.set('WWW-Authenticate', 'Bearer realm="KOIN"');
      next(error);
    }
  };
}
