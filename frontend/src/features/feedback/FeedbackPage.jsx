import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { IconArrowBack, IconSliders, MsIcon } from '../../shared/ui/Icons.jsx';
import { FeedbackCard } from './FeedbackCard.jsx';
import { FeedbackComposer } from './FeedbackComposer.jsx';
import { FeedbackDetail } from './FeedbackDetail.jsx';
import { FeedbackFilters } from './FeedbackFilters.jsx';
import { feedbackService } from './feedback.service.js';
import './feedback.css';

const DEFAULT_FILTERS = { status: '', orderBy: 'likes' };

function FeedbackSkeleton() {
  return (
    <div className="feedback-list" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div className="feedback-card feedback-skeleton" key={index}>
          <div className="feedback-skeleton__head">
            <span className="feedback-skeleton__avatar" />
            <span className="feedback-skeleton__line feedback-skeleton__line--author" />
          </div>
          <div className="feedback-skeleton__body">
            <span className="feedback-skeleton__line feedback-skeleton__line--short" />
            <span className="feedback-skeleton__line feedback-skeleton__line--title" />
            <span className="feedback-skeleton__line" />
            <span className="feedback-skeleton__line feedback-skeleton__line--medium" />
          </div>
          <div className="feedback-skeleton__footer">
            <span className="feedback-skeleton__pill" />
            <span className="feedback-skeleton__pill feedback-skeleton__pill--small" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FeedbackPage({ onBack }) {
  const { user } = useAuth();
  const [allPosts, setAllPosts] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerOrigin, setComposerOrigin] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filtersOrigin, setFiltersOrigin] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [detailOrigin, setDetailOrigin] = useState(null);

  const load = useCallback(() => {
    setError('');
    try {
      setAllPosts(feedbackService.list({ orderBy: 'date' }));
    } catch {
      setAllPosts([]);
      setError('No pudimos cargar el feedback.');
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 180);
    return () => window.clearTimeout(timer);
  }, [load]);

  const posts = useMemo(() => {
    const list = (allPosts ?? []).filter(
      (post) => !filters.status || post.status === filters.status,
    );
    return [...list].sort((left, right) => {
      if (filters.orderBy === 'date') {
        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      }
      const likeDelta = right.likes.length - left.likes.length;
      if (likeDelta !== 0) return likeDelta;
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });
  }, [allPosts, filters]);

  const activePost = useMemo(
    () => (allPosts ?? []).find((post) => post.id === activeId) ?? null,
    [allPosts, activeId],
  );

  const loading = allPosts === null && !error;
  const hasActiveFilters = filters.status !== '' || filters.orderBy !== 'likes';

  const createPost = (body) => {
    feedbackService.create({
      authorId: user.id,
      authorName: user.name,
      body,
    });
    load();
  };

  const toggleLike = (postId) => {
    try {
      feedbackService.toggleLike(postId, user);
      load();
    } catch {
      setError('No pudimos actualizar el me gusta.');
    }
  };

  const addComment = (postId, body) => {
    feedbackService.addComment(postId, {
      authorId: user.id,
      authorName: user.name,
      body,
    });
    load();
  };

  const deletePost = (postId) => {
    feedbackService.remove(postId, user.id);
    setActiveId(null);
    load();
  };

  const openDetail = (post, event) => {
    setDetailOrigin(event.currentTarget.getBoundingClientRect());
    setActiveId(post.id);
  };

  return (
    <section className="feedback-page">
      <div className="feedback-shell">
        <div className="feedback-header">
          <button type="button" className="feedback-back" onClick={onBack}>
            <IconArrowBack size={18} />
            <span>Volver a la app</span>
          </button>
        </div>

        <div className="feedback-title-row">
          <h1 className="feedback-title">Feedback</h1>
          <button
            type="button"
            className={`feedback-icon-btn ${hasActiveFilters ? 'is-active' : ''}`}
            aria-label="Filtros"
            title="Filtros"
            onClick={(event) => {
              setFiltersOrigin(event.currentTarget.getBoundingClientRect());
              setFiltersOpen(true);
            }}
          >
            <IconSliders size={20} />
          </button>
        </div>

        <button
          type="button"
          className="feedback-compose-card"
          onClick={(event) => {
            setComposerOrigin(event.currentTarget.getBoundingClientRect());
            setComposerOpen(true);
          }}
        >
          <span className="feedback-compose-placeholder">Me encanta esta app</span>
          <span className="feedback-compose-actions">
            <span className="feedback-pill-btn">Postear</span>
          </span>
        </button>

        {error && (
          <div className="koin-alert" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
              Reintentar
            </button>
          </div>
        )}

        {loading && <FeedbackSkeleton />}

        {!loading && posts.length > 0 && (
          <div className="feedback-list" aria-live="polite">
            {posts.map((post) => (
              <FeedbackCard
                key={post.id}
                post={post}
                liked={post.likes.some((like) => like.id === user.id)}
                onOpen={(event) => openDetail(post, event)}
                onToggleLike={() => toggleLike(post.id)}
              />
            ))}
          </div>
        )}

        {!loading && !error && posts.length === 0 && (
          <div className="feedback-empty">
            <MsIcon name="forum" size={44} className="feedback-empty__icon" />
            <p className="feedback-empty__title">Todavía no hay publicaciones</p>
            <p className="feedback-empty__copy">
              {hasActiveFilters
                ? 'No hay publicaciones con estos filtros.'
                : 'Sé la primera persona en contar qué te gustaría mejorar.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="feedback-pill-btn feedback-pill-btn--soft"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Quitar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {composerOpen && (
        <FeedbackComposer
          originRect={composerOrigin}
          onClose={() => setComposerOpen(false)}
          onSubmit={createPost}
        />
      )}
      {filtersOpen && (
        <FeedbackFilters
          filters={filters}
          originRect={filtersOrigin}
          onApply={setFilters}
          onClose={() => setFiltersOpen(false)}
        />
      )}
      {activePost && (
        <FeedbackDetail
          post={activePost}
          originRect={detailOrigin}
          currentUser={user}
          onClose={() => setActiveId(null)}
          onToggleLike={toggleLike}
          onAddComment={addComment}
          onDelete={deletePost}
        />
      )}
    </section>
  );
}
