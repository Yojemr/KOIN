import { IconChat, IconCheck, IconThumbUp, MsIcon } from '../../shared/ui/Icons.jsx';
import {
  feedbackAvatarHue,
  feedbackDisplayName,
  feedbackInitials,
  feedbackStatus,
  feedbackType,
  formatFeedbackDate,
  showStatusChip,
} from './feedback.constants.js';

export function FeedbackAvatar({ name, size = 'normal' }) {
  return (
    <span
      className={`feedback-avatar feedback-avatar--${size}`}
      style={{ '--feedback-avatar-hue': feedbackAvatarHue(name) }}
      aria-hidden="true"
    >
      {feedbackInitials(name)}
    </span>
  );
}

export function FeedbackAuthor({ name, isTeam = false, size = 'normal', showName = true }) {
  return (
    <span className="feedback-author">
      <FeedbackAvatar name={name} size={size} />
      {showName && (
        <span className="feedback-author__name">
          {feedbackDisplayName(name)}
          {isTeam && <IconCheck size={16} className="feedback-team-check" />}
        </span>
      )}
    </span>
  );
}

export function FeedbackStatusChip({ status }) {
  const meta = feedbackStatus(status);
  return (
    <span className="feedback-status-chip" data-tone={meta.tone}>
      {meta.label}
    </span>
  );
}

export function FeedbackMeta({ post, status = post.status, className = '' }) {
  const type = feedbackType(post.type);
  return (
    <div className={`feedback-meta-row ${className}`.trim()}>
      <span className="feedback-meta">
        <MsIcon name={type.icon} size={16} filled />
        {type.label}
      </span>
      <span className="feedback-meta">{formatFeedbackDate(post.createdAt)}</span>
      {showStatusChip(status) && <FeedbackStatusChip status={status} />}
    </div>
  );
}

export function FeedbackLikeButton({ liked, count, onToggle, label }) {
  return (
    <button
      type="button"
      className={`feedback-like-btn ${liked ? 'is-liked' : ''}`}
      aria-pressed={liked}
      aria-label={label ?? (liked ? 'Quitar me gusta' : 'Me gusta')}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
    >
      <IconThumbUp size={18} filled={liked} />
      <span className="feedback-like-btn__count">{count}</span>
    </button>
  );
}

export function FeedbackCommentCount({ count, label = 'Comentarios' }) {
  return (
    <span className="feedback-comment-count" aria-label={`${count} ${label.toLowerCase()}`}>
      <IconChat size={18} filled />
      <span>{count}</span>
    </span>
  );
}
