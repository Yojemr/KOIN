export const FEEDBACK_TYPES = {
  bug: { label: 'Bug', icon: 'bug_report' },
  feature: { label: 'Funcionalidad', icon: 'new_releases' },
  criticism: { label: 'Crítica', icon: 'heart_broken' },
  praise: { label: 'Elogio', icon: 'stars_2' },
  suggestion: { label: 'Sugerencia', icon: 'light_mode' },
  other: { label: 'Otro', icon: 'feedback' },
};

export const FEEDBACK_STATUSES = {
  new: { label: 'Nuevo', tone: 'light' },
  reviewing: { label: 'En revisión', tone: 'alert' },
  planned: { label: 'Planeado', tone: 'primary' },
  done: { label: 'Hecho', tone: 'success' },
  declined: { label: 'Descartado', tone: 'light-error' },
};

export const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  ...Object.entries(FEEDBACK_STATUSES).map(([value, meta]) => ({ value, label: meta.label })),
];

export const ORDER_OPTIONS = [
  { value: 'likes', label: 'Más likes' },
  { value: 'date', label: 'Fecha' },
];

export const FEEDBACK_BODY_MAX = 1000;

export function feedbackType(type) {
  return FEEDBACK_TYPES[type] ?? FEEDBACK_TYPES.other;
}

export function feedbackStatus(status) {
  return FEEDBACK_STATUSES[status] ?? FEEDBACK_STATUSES.new;
}

export function showStatusChip(status) {
  return Boolean(status) && status !== 'new';
}

export function formatFeedbackDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  }).formatToParts(date);
  return parts
    .map((part) => (part.type === 'month'
      ? part.value.charAt(0).toUpperCase() + part.value.slice(1)
      : part.value))
    .join('');
}

export function feedbackInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase() || '?';
}

export function feedbackDisplayName(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 2) return `${words[0]} ${words[1]} ${words[2].charAt(0)}.`;
  return words.slice(0, 2).join(' ') || 'Usuario';
}

export function feedbackAvatarHue(name = '') {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 360;
  }
  return hash;
}
