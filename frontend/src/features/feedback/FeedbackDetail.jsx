import { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog.jsx';
import {
  IconClose,
  IconExpandMore,
  IconTrash,
} from '../../shared/ui/Icons.jsx';
import { ModalPortal } from '../../shared/ui/ModalPortal.jsx';
import {
  FeedbackAuthor,
  FeedbackCommentCount,
  FeedbackLikeButton,
  FeedbackMeta,
} from './FeedbackBits.jsx';
import { FeedbackComposer } from './FeedbackComposer.jsx';
import { FeedbackLikesModal } from './FeedbackLikesModal.jsx';
import { useMorphPanel } from './useMorphPanel.js';

export function FeedbackDetail({
  post,
  originRect,
  currentUser,
  onClose,
  onToggleLike,
  onAddComment,
  onDelete,
}) {
  const [commentOpen, setCommentOpen] = useState(false);
  const [commentOrigin, setCommentOrigin] = useState(null);
  const [likesOpen, setLikesOpen] = useState(false);
  const [likesOrigin, setLikesOrigin] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteOriginRef = useRef(null);
  const commentsEndRef = useRef(null);
  const previousCommentsRef = useRef(post.comments.length);
  const { panelRef, requestClose } = useMorphPanel(originRect, onClose, {
    fullscreen: true,
    duration: 520,
    exitDuration: 240,
  });

  const liked = post.likes.some((like) => like.id === currentUser.id);
  const isOwn = post.authorId === currentUser.id;

  useEffect(() => {
    const count = post.comments.length;
    if (count > previousCommentsRef.current) {
      commentsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    previousCommentsRef.current = count;
  }, [post.comments.length]);

  const openComposer = (event) => {
    setCommentOrigin(event.currentTarget.getBoundingClientRect());
    setCommentOpen(true);
  };

  const openLikes = (event) => {
    setLikesOrigin(event.currentTarget.getBoundingClientRect());
    setLikesOpen(true);
  };

  const submitComment = (body) => {
    onAddComment(post.id, body);
  };

  const confirmDelete = () => {
    setDeleteOpen(false);
    requestClose();
    window.setTimeout(() => onDelete(post.id), 260);
  };

  return (
    <ModalPortal onClose={requestClose} originElement={null}>
      <div
        className="feedback-detail-screen"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Publicación de ${post.authorName}`}
      >
        <div className="feedback-detail__inner">
          <div className="feedback-detail__toolbar">
            <button type="button" className="feedback-back" onClick={requestClose}>
              <IconClose size={18} />
              <span>Cerrar</span>
            </button>
            {isOwn && (
              <button
                type="button"
                className="feedback-delete-btn"
                onClick={(event) => {
                  deleteOriginRef.current = event.currentTarget;
                  setDeleteOpen(true);
                }}
              >
                <IconTrash size={16} />
                <span>Eliminar</span>
              </button>
            )}
          </div>

          <article className="feedback-detail__post">
            <header className="feedback-detail__author">
              <FeedbackAuthor name={post.authorName} isTeam={post.isTeam} />
            </header>
            <div className="feedback-detail__content">
              <FeedbackMeta post={post} />
              {post.title && <h2 className="feedback-detail__title">{post.title}</h2>}
              <p className="feedback-detail__text">{post.body}</p>
            </div>
            <footer className="feedback-detail__footer">
              <div className="feedback-detail__actions">
                <FeedbackLikeButton
                  liked={liked}
                  count={post.likes.length}
                  onToggle={() => onToggleLike(post.id)}
                />
                <button
                  type="button"
                  className="feedback-pill-btn feedback-pill-btn--soft feedback-pill-btn--icon"
                  aria-label="Ver quién dio me gusta"
                  title="Ver likes"
                  onClick={openLikes}
                >
                  <IconExpandMore size={20} />
                </button>
              </div>
              <FeedbackCommentCount count={post.comments.length} />
            </footer>
          </article>

          <button
            type="button"
            className="feedback-compose-card feedback-compose-card--comment"
            onClick={openComposer}
          >
            <span className="feedback-compose-placeholder">Estoy de acuerdo</span>
            <span className="feedback-compose-actions">
              <span className="feedback-pill-btn">Postear</span>
            </span>
          </button>

          <section className="feedback-comments" aria-label="Comentarios">
            {post.comments.length === 0 && (
              <p className="feedback-comments__empty">No hay comentarios</p>
            )}
            {post.comments.map((comment) => (
              <article className="feedback-comment" key={comment.id}>
                <FeedbackAuthor
                  name={comment.authorName}
                  isTeam={comment.isTeam}
                  size="small"
                />
                <p className="feedback-comment__body">{comment.body}</p>
              </article>
            ))}
            <div ref={commentsEndRef} />
          </section>
        </div>

        {commentOpen && (
          <FeedbackComposer
            originRect={commentOrigin}
            placeholder="Estoy de acuerdo"
            dialogLabel="Nuevo comentario"
            onClose={() => setCommentOpen(false)}
            onSubmit={submitComment}
          />
        )}
        {likesOpen && (
          <FeedbackLikesModal
            likes={post.likes}
            originRect={likesOrigin}
            onClose={() => setLikesOpen(false)}
          />
        )}
        <ConfirmDialog
          open={deleteOpen}
          title="Eliminar publicación"
          description="¿Seguro que quieres eliminar esta publicación? No se puede deshacer."
          confirmLabel="Eliminar"
          cancelLabel="Cancelar"
          originElement={deleteOriginRef.current}
          onConfirm={confirmDelete}
          onClose={() => setDeleteOpen(false)}
        />
      </div>
    </ModalPortal>
  );
}
