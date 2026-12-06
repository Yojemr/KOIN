import { useEffect, useState } from 'react';
export function MsIcon({ name, size = 18, filled = false, className = '' }) {
  const pieClass = name === 'pie_chart' ? 'ms-icon--pie' : '';
  return (
    <span
      className={`ms-icon ${pieClass} ${filled ? 'is-filled' : ''} ${className}`.trim()}
      style={{
        fontSize: typeof size === 'number' ? `${size}px` : size,
        width: typeof size === 'number' ? `${size}px` : size,
        height: typeof size === 'number' ? `${size}px` : size,
      }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
export function BrandMark({ className = '' }) {
  return (
    <span className={`brand-mark ${className}`} aria-hidden="true">
      <svg viewBox="0 0 32 32" width="18" height="18" fill="none">
        <path
          d="M8.5 6.5h4.2v8.1l7.1-8.1h5.6L17.2 15.8l8.6 9.7h-5.8l-7.3-8.4v8.4H8.5V6.5z"
          fill="currentColor"
        />
        <circle cx="24.2" cy="7.2" r="1.9" fill="currentColor" />
      </svg>
    </span>
  );
}
export function IconDashboard({ size = 20, filled = false }) {
  return <MsIcon name="home" size={size} filled={filled} />;
}
export function IconTransactions({ size = 20, filled = false }) {
  return <MsIcon name="table_rows" size={size} filled={filled} />;
}
export function IconBudgets({ size = 20, filled = false }) {
  return <MsIcon name="pie_chart" size={size} filled={filled} />;
}
export function IconCategories({ size = 20, filled = false }) {
  return <MsIcon name="category" size={size} filled={filled} />;
}
export function IconExpandAll({ size = 18, className = '' }) {
  return <MsIcon name="expand_all" size={size} className={className} />;
}
export function IconSettings({ size = 18 }) {
  return <MsIcon name="settings" size={size} />;
}
export function IconLanding({ size = 18 }) {
  return <MsIcon name="home" size={size} />;
}
export function IconLogout({ size = 18 }) {
  return <MsIcon name="logout" size={size} />;
}
export function IconSun({ size = 18 }) {
  return <MsIcon name="sunny" size={size} />;
}
export function IconMoon({ size = 18 }) {
  return <MsIcon name="dark_mode" size={size} />;
}
export function IconPlus({ size = 20 }) {
  return <MsIcon name="add" size={size} />;
}
export function IconArrowUpRight({ size = 16 }) {
  return <MsIcon name="arrow_outward" size={size} />;
}
export function IconArrowDownLeft({ size = 16 }) {
  return <MsIcon name="south_west" size={size} />;
}
export function IconSearch({ size = 18 }) {
  return <MsIcon name="search" size={size} />;
}
export function IconFilter({ size = 18 }) {
  return <MsIcon name="filter_list" size={size} />;
}
export function IconSliders({ size = 18 }) {
  return <MsIcon name="page_info" size={size} />;
}
export function IconDownload({ size = 18 }) {
  return <MsIcon name="download" size={size} />;
}
export function IconCalendar({ size = 15 }) {
  return <MsIcon name="calendar_today" size={size} />;
}
export function IconMoney({ size = 15 }) {
  return <MsIcon name="payments" size={size} />;
}
export function IconText({ size = 15 }) {
  return <MsIcon name="notes" size={size} />;
}
export function IconUser({ size = 18 }) {
  return <MsIcon name="person" size={size} />;
}
export function IconGrid({ size = 20 }) {
  return <MsIcon name="apps" size={size} />;
}
export function IconRefresh({ size = 18 }) {
  return <MsIcon name="restart_alt" size={size} />;
}
export function IconPalette({ size = 18, filled = false }) {
  return <MsIcon name="palette" size={size} filled={filled} />;
}
export function IconStar({ size = 16 }) {
  return <MsIcon name="star" size={size} />;
}
export function IconHeart({ size = 14 }) {
  return <MsIcon name="favorite" size={size} filled />;
}
export function IconEdit({ size = 16 }) {
  return <MsIcon name="edit" size={size} />;
}
export function IconTrash({ size = 16 }) {
  return <MsIcon name="delete" size={size} />;
}
export function IconClose({ size = 18 }) {
  return <MsIcon name="close" size={size} />;
}
export function IconEye({ size = 18, open = false }) {
  return <MsIcon name={open ? 'visibility' : 'visibility_off'} size={size} />;
}
export function IconSpark({ size = 18 }) {
  return <MsIcon name="auto_awesome" size={size} />;
}
export function IconSparkles({ size = 18 }) {
  return <MsIcon name="auto_awesome" size={size} />;
}
export function IconWand({ size = 20 }) {
  return <MsIcon name="wand_stars" size={size} filled />;
}
export function IconWallet({ size = 18 }) {
  return <MsIcon name="account_balance_wallet" size={size} />;
}
export function IconShield({ size = 18 }) {
  return <MsIcon name="shield" size={size} />;
}
export function IconChevronLeft({ size = 18 }) {
  return <MsIcon name="chevron_left" size={size} />;
}
export function IconChevronRight({ size = 18 }) {
  return <MsIcon name="chevron_right" size={size} />;
}
export function IconMoreVertical({ size = 20 }) {
  return <MsIcon name="more_vert" size={size} />;
}
const UNKNOWN_CATEGORY_EMOJI = '❓';
const CATEGORY_EMOJI_RULES = [
  { emoji: '🏠', terms: ['hogar', 'casa', 'vivienda', 'arriendo', 'alquiler', 'renta', 'mueble', 'decoracion', 'limpieza', 'mantenimiento hogar', 'home', 'housing', 'rent', 'furniture'] },
  { emoji: '☕️', terms: ['cafe', 'cafeteria', 'coffee', 'espresso', 'expreso', 'capuccino', 'cappuccino', 'americano', 'latte', 'te', 'infusion', 'bebida caliente', 'chocolate caliente'] },
  { emoji: '🥤', terms: ['bebida', 'bebidas', 'jugo', 'zumo', 'refresco', 'gaseosa', 'soda', 'batido', 'licuado', 'drink', 'beverage', 'juice', 'soft drink'] },
  { emoji: '🍽️', terms: ['comida', 'aliment', 'mercado', 'supermercado', 'restaurante', 'cafe', 'desayuno', 'almuerzo', 'cena', 'fruta', 'verdura', 'domicilio', 'panaderia', 'helado', 'comestible', 'food', 'groceries', 'restaurant', 'meal'] },
  { emoji: '🚗', terms: ['transporte', 'movilidad', 'gasolina', 'combustible', 'parqueadero', 'peaje', 'taxi', 'uber', 'bus', 'metro', 'carro', 'auto', 'vehiculo', 'mecanico', 'taller', 'transport', 'fuel', 'commute', 'car'] },
  { emoji: '✈️', terms: ['viaje', 'hotel', 'vuelo', 'avion', 'hostal', 'turismo', 'maleta', 'excursion', 'vacacion', 'travel', 'flight', 'airfare', 'trip'] },
  { emoji: '🩺', terms: ['salud', 'medic', 'farmacia', 'consulta', 'odont', 'terapia', 'clinica', 'hospital', 'seguro medico', 'health', 'doctor', 'medicine', 'dental'] },
  { emoji: '🏋️‍♀️', terms: ['gym', 'gimnasio', 'deporte', 'ejercicio', 'entrenamiento', 'fitness', 'yoga', 'workout', 'exercise'] },
  { emoji: '📚', terms: ['educa', 'estudio', 'curso', 'libro', 'universidad', 'colegio', 'escuela', 'matricula', 'clase', 'education', 'school', 'tuition', 'books'] },
  { emoji: '🐾', terms: ['mascota', 'perro', 'gato', 'veterinaria', 'veterinario', 'croqueta', 'pet', 'puppy', 'kitten', 'vet'] },
  { emoji: '💳', terms: ['suscripcion', 'membresia', 'plan mensual', 'netflix', 'spotify', 'streaming', 'subscription', 'membership'] },
  { emoji: '🎬', terms: ['ocio', 'entretenimiento', 'cine', 'juego', 'musica', 'concierto', 'teatro', 'entertainment', 'movie', 'concert', 'games'] },
  { emoji: '⚡', terms: ['servicio', 'luz', 'agua', 'internet', 'energia', 'telefono', 'celular', 'gas', 'telefonia', 'utilities', 'electricity', 'water', 'phone', 'bills'] },
  { emoji: '💼', terms: ['salario', 'trabajo', 'ingreso', 'nomina', 'sueldo', 'freelance', 'empleo', 'oficina', 'salary', 'income', 'work', 'business'] },
  { emoji: '👛', terms: ['billetera', 'monedero', 'cartera', 'wallet', 'purse', 'coin purse'] },
  { emoji: '💰', terms: ['ahorro', 'inversion', 'banco', 'efectivo', 'dinero', 'interes', 'prestamo', 'impuesto', 'finanza', 'savings', 'investment', 'bank', 'money', 'tax'] },
  { emoji: '🎁', terms: ['donacion', 'caridad', 'regalo', 'beneficencia', 'gift', 'donation', 'charity'] },
  { emoji: '🛍️', terms: ['compra', 'ropa', 'tienda', 'zapato', 'accesorio', 'shopping', 'clothing', 'apparel'] },
  { emoji: '💄', terms: ['belleza', 'estetica', 'cosmetica', 'maquillaje', 'peluqueria', 'barberia', 'spa', 'cuidado personal', 'beauty', 'makeup', 'haircut'] },
  { emoji: '👶', terms: ['hijo', 'hija', 'bebe', 'nino', 'nina', 'guarderia', 'familia', 'pension alimenticia', 'baby', 'child', 'family', 'kids'] },
  { emoji: '🛡️', terms: ['seguro', 'poliza', 'aseguradora', 'insurance'] },
];
function normalizeCategoryName(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
function getCategoryEmoji(name) {
  const normalized = normalizeCategoryName(name);
  if (!normalized) return UNKNOWN_CATEGORY_EMOJI;
  let bestMatch = null;
  let bestScore = 0;
  for (const rule of CATEGORY_EMOJI_RULES) {
    for (const rawTerm of rule.terms) {
      const term = normalizeCategoryName(rawTerm);
      const matched = term.length < 5
        ? normalized.split(' ').some((token) => token === term || token === term + 's' || token === term + 'es')
        : normalized.includes(term);
      if (!matched) continue;
      const score = term.length + term.split(' ').length * 4;
      if (score > bestScore) {
        bestMatch = rule.emoji;
        bestScore = score;
      }
    }
  }
  return bestMatch ?? UNKNOWN_CATEGORY_EMOJI;
}
export function categoryEmoji(name = '') {
  return getCategoryEmoji(name);
}
let emojiIndexPromise;
const resolvedEmojiCache = new Map();
const IGNORED_CATEGORY_WORDS = new Set([
  'categoria', 'categorias', 'gasto', 'gastos', 'ingreso', 'ingresos', 'pago', 'pagos',
  'compra', 'compras', 'mensual', 'mensuales', 'personal', 'otros', 'otro', 'varios',
  'para', 'con', 'por', 'del', 'las', 'los', 'una', 'uno', 'the', 'and', 'for',
]);
function normalizeEmojiSearch(value) {
  return normalizeCategoryName(value).split(' ').filter((token) =>
    token.length > 2 && !IGNORED_CATEGORY_WORDS.has(token),
  );
}
async function loadEmojiIndex() {
  emojiIndexPromise ??= import('./data/emoji-annotations-es.json').then((module) => module.default);
  return emojiIndexPromise;
}
function resolveEmojiFromIndex(name, entries) {
  const input = normalizeEmojiSearch(name);
  if (!input.length) return null;
  const ranked = [];
  for (const [emoji, shortName, annotations] of entries) {
    let score = 0;
    let matched = 0;
    const titleTokens = normalizeEmojiSearch(shortName);
    for (const rawTerm of annotations) {
      const term = normalizeCategoryName(rawTerm);
      if (!term) continue;
      if (input.some((token) => token === term)) {
        score = Math.max(score, 12 + term.length);
        matched += 1;
        continue;
      }
      const termTokens = term.split(' ').filter((token) => token.length > 2);
      const overlap = input.filter((token) => termTokens.some((termToken) =>
        termToken === token || (token.length >= 5 && termToken.startsWith(token)) ||
        (termToken.length >= 5 && token.startsWith(termToken)),
      )).length;
      if (overlap) {
        const phrase = input.length > 1 && input.every((token) => term.includes(token));
        score = Math.max(score, (phrase ? 10 : 4) + overlap * 3 + Math.min(term.length, 12) / 10);
        matched += overlap;
      }
    }
    if (matched) {
      const titleOverlap = input.filter((token) => titleTokens.includes(token)).length;
      const titleStartsWithInput = input.some((token) => normalizeCategoryName(shortName).startsWith(token));
      ranked.push({
        emoji,
        score,
        titleScore: titleOverlap * 3 + (titleStartsWithInput ? 2 : 0),
        titleLength: normalizeCategoryName(shortName).length,
      });
    }
  }
  ranked.sort((left, right) => right.score - left.score || right.titleScore - left.titleScore || left.titleLength - right.titleLength);
  if (!ranked.length || ranked[0].score < 7) return null;
  return ranked[0].emoji;
}
export function CategoryEmoji({ name = '', className = '' }) {
  const normalizedName = normalizeCategoryName(name);
  const curatedEmoji = getCategoryEmoji(name);
  const [emoji, setEmoji] = useState(curatedEmoji);
  useEffect(() => {
    let active = true;
    setEmoji(curatedEmoji);
    if (curatedEmoji !== UNKNOWN_CATEGORY_EMOJI || !normalizedName) return () => { active = false; };
    const cached = resolvedEmojiCache.get(normalizedName);
    if (cached) {
      setEmoji(cached);
      return () => { active = false; };
    }
    loadEmojiIndex().then((entries) => {
      const match = resolveEmojiFromIndex(name, entries) ?? UNKNOWN_CATEGORY_EMOJI;
      resolvedEmojiCache.set(normalizedName, match);
      if (active) setEmoji(match);
    }).catch(() => {
    });
    return () => { active = false; };
  }, [curatedEmoji, name, normalizedName]);
  return <span className={`category-emoji ${className}`.trim()} aria-hidden="true">{emoji}</span>;
}
