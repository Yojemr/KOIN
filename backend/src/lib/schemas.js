import { z } from 'zod';

export const id = z.coerce.number().int().positive();

const asString = z.union([z.string(), z.number()]).transform(String);

// Decimales exactos: se reciben como string/number y se guardan como DECIMAL(14,2).
// Un número con ruido de coma flotante (0.30000000000000004) se rechaza.
export const moneyPositive = asString.refine(
  (v) => /^\d{1,12}(\.\d{1,2})?$/.test(v) && Number(v) > 0,
  'Monto positivo con máximo 2 decimales',
);

export const moneyNonNegative = asString.refine(
  (v) => /^\d{1,12}(\.\d{1,2})?$/.test(v),
  'Monto no negativo con máximo 2 decimales',
);

export const dateString = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Fecha inválida (usa YYYY-MM-DD o ISO 8601)');

export const transactionType = z.enum(['INCOME', 'EXPENSE']);
