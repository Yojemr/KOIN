/**
 * Constantes del módulo de autenticación y perfil.
 *
 * La sesión se guarda en localStorage bajo una clave versionada para poder
 * migrarla o invalidarla sin afectar otras claves de la aplicación.
 */
export const SESSION_STORAGE_KEY = 'koin.auth.session.v1';

/**
 * Monedas ISO 4217 sugeridas en el formulario. El backend acepta cualquier
 * código de tres letras, por lo que el campo también permite escribir otro.
 */
export const CURRENCIES = [
  { code: 'COP', name: 'Peso colombiano' },
  { code: 'USD', name: 'Dólar estadounidense' },
  { code: 'EUR', name: 'Euro' },
  { code: 'MXN', name: 'Peso mexicano' },
  { code: 'ARS', name: 'Peso argentino' },
  { code: 'CLP', name: 'Peso chileno' },
  { code: 'PEN', name: 'Sol peruano' },
  { code: 'BRL', name: 'Real brasileño' },
  { code: 'UYU', name: 'Peso uruguayo' },
  { code: 'BOB', name: 'Boliviano' },
  { code: 'PYG', name: 'Guaraní paraguayo' },
  { code: 'VES', name: 'Bolívar venezolano' },
  { code: 'CRC', name: 'Colón costarricense' },
  { code: 'GTQ', name: 'Quetzal guatemalteco' },
  { code: 'HNL', name: 'Lempira hondureño' },
  { code: 'NIO', name: 'Córdoba nicaragüense' },
  { code: 'DOP', name: 'Peso dominicano' },
  { code: 'PAB', name: 'Balboa panameño' },
  { code: 'CAD', name: 'Dólar canadiense' },
  { code: 'GBP', name: 'Libra esterlina' },
  { code: 'CHF', name: 'Franco suizo' },
  { code: 'JPY', name: 'Yen japonés' },
  { code: 'CNY', name: 'Yuan chino' },
];

export const DEFAULT_CURRENCY = 'COP';

export const CURRENCY_CODES = CURRENCIES.map(({ code }) => code);
