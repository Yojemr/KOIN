import { FEEDBACK_BODY_MAX } from './feedback.constants.js';

const STORAGE_KEY = 'koin.feedback.posts.v1';

const LIKE_NAMES = [
  'Ana B.', 'Carlos M.', 'Elena R.', 'Iván T.', 'Paula G.', 'Hugo L.',
  'Marta S.', 'Leo C.', 'Vera N.', 'Tomás A.', 'Clara F.', 'Bruno D.',
  'Irene V.', 'Pablo J.', 'Sofía H.', 'Álex Q.',
];

let cache = null;

function randomId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `feedback-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function seedLikes(prefix, count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `${prefix}-like-${index + 1}`,
    name: LIKE_NAMES[index % LIKE_NAMES.length],
  }));
}

function seedComment(id, authorId, authorName, body, hours, isTeam = false) {
  return {
    id,
    authorId,
    authorName,
    isTeam,
    body,
    createdAt: hoursAgo(hours),
  };
}

function buildSeed() {
  return [
    {
      id: 'seed-praise-resumen',
      authorId: 'seed-lucia',
      authorName: 'Lucía M.',
      isTeam: false,
      type: 'praise',
      title: 'El resumen mensual por fin me dice algo claro',
      body: 'Antes revisaba tres hojas de cálculo para saber cómo iba el mes. Ahora abro KOIN, veo el balance y entiendo en segundos qué pasó con mi dinero.',
      status: 'done',
      createdAt: hoursAgo(3 * 24 + 4),
      likes: seedLikes('lucia', 14),
      comments: [
        seedComment(
          'seed-comment-praise-1',
          'seed-diego',
          'Diego S.',
          'Totalmente de acuerdo. El desglose por categoría es clarísimo.',
          3 * 24 + 2,
        ),
        seedComment(
          'seed-comment-praise-2',
          'seed-lucia',
          'Lucía M.',
          '¡Gracias! Justo eso era lo que quería contar.',
          3 * 24 + 1,
        ),
      ],
    },
    {
      id: 'seed-suggestion-dividir',
      authorId: 'seed-mateo',
      authorName: 'Mateo R.',
      isTeam: false,
      type: 'suggestion',
      title: 'Poder dividir un gasto entre dos categorías',
      body: 'Compro mercado y aseo en la misma salida. Me gustaría repartir ese movimiento entre Comida y Casa sin tener que crear dos registros a mano.',
      status: 'planned',
      createdAt: hoursAgo(6 * 24 + 7),
      likes: seedLikes('mateo', 9),
      comments: [
        seedComment(
          'seed-comment-suggestion-1',
          'seed-nora',
          'Nora V.',
          'Yo también lo necesito. Mientras tanto uso dos movimientos.',
          6 * 24 + 3,
        ),
      ],
    },
    {
      id: 'seed-bug-presupuesto',
      authorId: 'seed-sara',
      authorName: 'Sara G.',
      isTeam: false,
      type: 'bug',
      title: 'El total del presupuesto cambia al volver de mes',
      body: 'Si entro a Presupuestos, cambio de mes y vuelvo al actual, el total se queda con el valor del mes anterior hasta que recargo la página.',
      status: 'reviewing',
      createdAt: hoursAgo(2 * 24 + 5),
      likes: seedLikes('sara', 5),
      comments: [
        seedComment(
          'seed-comment-bug-1',
          'seed-equipo',
          'Equipo KOIN',
          'Gracias por el detalle. Lo estamos revisando para el próximo ajuste.',
          2 * 24 + 1,
          true,
        ),
      ],
    },
    {
      id: 'seed-feature-oled',
      authorId: 'seed-equipo',
      authorName: 'Equipo KOIN',
      isTeam: true,
      type: 'feature',
      title: 'Nuevos temas y navegación más ligera',
      body: 'Ya puedes cambiar el color de la app y el estilo de la navegación desde Apariencia. Cuéntanos qué combinación te funciona mejor.',
      status: 'done',
      createdAt: hoursAgo(8 * 24 + 2),
      likes: seedLikes('equipo', 21),
      comments: [],
    },
    {
      id: 'seed-other-orden',
      authorId: 'seed-dani',
      authorName: 'Dani P.',
      isTeam: false,
      type: 'other',
      title: '',
      body: 'Me gusta que todo esté en español y que no haya que configurar mil cosas para empezar. La app se siente rápida.',
      status: 'new',
      createdAt: hoursAgo(10 * 24 + 6),
      likes: seedLikes('dani', 3),
      comments: [],
    },
  ];
}

function isPost(value) {
  return Boolean(
    value
    && typeof value.id === 'string'
    && typeof value.authorName === 'string'
    && typeof value.body === 'string'
    && Array.isArray(value.likes)
    && Array.isArray(value.comments),
  );
}

function persist(posts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch {
    // Sin almacenamiento disponible se mantiene la copia en memoria.
  }
}

function load() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(isPost)) {
        cache = parsed;
        return cache;
      }
    }
  } catch {
    // Datos corruptos o almacenamiento bloqueado: se regeneran los ejemplos.
  }
  cache = buildSeed();
  persist(cache);
  return cache;
}

function clonePost(post) {
  return {
    ...post,
    likes: post.likes.map((like) => ({ ...like })),
    comments: post.comments.map((comment) => ({ ...comment })),
  };
}

function save(posts) {
  cache = posts;
  persist(posts);
}

function findPost(posts, id) {
  const post = posts.find((item) => item.id === id);
  if (!post) throw new Error('La publicación ya no existe.');
  return post;
}

export const feedbackService = {
  list({ status = '', orderBy = 'likes' } = {}) {
    const posts = load()
      .filter((post) => !status || post.status === status)
      .map(clonePost);
    posts.sort((left, right) => {
      if (orderBy === 'date') {
        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      }
      const likeDelta = right.likes.length - left.likes.length;
      if (likeDelta !== 0) return likeDelta;
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });
    return posts;
  },

  get(id) {
    const post = load().find((item) => item.id === id);
    return post ? clonePost(post) : null;
  },

  create({ authorId, authorName, body, type = 'other', title = '' }) {
    const cleanBody = String(body ?? '').trim();
    if (!cleanBody) throw new Error('Escribe tu opinión antes de postear.');
    if (cleanBody.length > FEEDBACK_BODY_MAX) {
      throw new Error(`La opinión no puede superar ${FEEDBACK_BODY_MAX} caracteres.`);
    }
    const posts = load();
    const post = {
      id: randomId(),
      authorId,
      authorName,
      isTeam: false,
      type,
      title: String(title ?? '').trim(),
      body: cleanBody,
      status: 'new',
      createdAt: new Date().toISOString(),
      likes: [],
      comments: [],
    };
    save([post, ...posts]);
    return clonePost(post);
  },

  toggleLike(id, user) {
    const posts = load();
    const post = findPost(posts, id);
    const index = post.likes.findIndex((like) => like.id === user.id);
    if (index >= 0) post.likes.splice(index, 1);
    else post.likes.push({ id: user.id, name: user.name });
    save(posts);
    return clonePost(post);
  },

  addComment(id, { authorId, authorName, body }) {
    const cleanBody = String(body ?? '').trim();
    if (!cleanBody) throw new Error('Escribe un comentario antes de postear.');
    if (cleanBody.length > FEEDBACK_BODY_MAX) {
      throw new Error(`El comentario no puede superar ${FEEDBACK_BODY_MAX} caracteres.`);
    }
    const posts = load();
    const post = findPost(posts, id);
    post.comments.push({
      id: randomId(),
      authorId,
      authorName,
      isTeam: false,
      body: cleanBody,
      createdAt: new Date().toISOString(),
    });
    save(posts);
    return clonePost(post);
  },

  remove(id, userId) {
    const posts = load();
    const post = findPost(posts, id);
    if (post.authorId !== userId) throw new Error('Solo puedes eliminar tus publicaciones.');
    save(posts.filter((item) => item.id !== id));
  },

  reset() {
    cache = buildSeed();
    persist(cache);
    return this.list();
  },
};
