import {
  FeedbackAuthor,
  FeedbackCommentCount,
  FeedbackLikeButton,
  FeedbackMeta,
} from './FeedbackBits.jsx';

export function FeedbackCard({ post, liked, onOpen, onToggleLike }) {
  const handleKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onOpen(event);
  };
  return (
    <article
      className="feedback-card"
      data-feedback-post
      role="button"
      tabIndex={0}
      aria-label={`Abrir publicación de ${post.authorName}`}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
    >
      <header className="feedback-card__head">
        <FeedbackAuthor name={post.authorName} isTeam={post.isTeam} size="medium" />
      </header>
      <div className="feedback-card__content">
        <FeedbackMeta post={post} />
        {post.title && <h2 className="feedback-card__title">{post.title}</h2>}
        <p className="feedback-card__text">{post.body}</p>
      </div>
      <footer className="feedback-card__footer">
        <div className="feedback-card__actions">
          <FeedbackLikeButton
            liked={liked}
            count={post.likes.length}
            onToggle={onToggleLike}
          />
        </div>
        <FeedbackCommentCount count={post.comments.length} />
      </footer>
    </article>
  );
}
