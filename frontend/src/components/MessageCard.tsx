import { mediaUrl } from '../api';
import type { Message } from '../api';
import { timeAgo } from '../format';

export function MessageCard({ message }: { message: Message }) {
  return (
    <article className="message-card">
      {message.content && <p className="message-text">{message.content}</p>}

      {message.attachment.length > 0 && (
        <div className="message-attachments">
          {message.attachment.map((item, index) => (
            <a
              key={`${item.secure_url}-${index}`}
              href={mediaUrl(item.secure_url)}
              target="_blank"
              rel="noreferrer"
            >
              <img src={mediaUrl(item.secure_url)} alt="Attachment sent with this message" loading="lazy" />
            </a>
          ))}
        </div>
      )}

      <div className="message-meta">
        <span className="badge">anonymous</span>
        <span>{timeAgo(message.createdAt)}</span>
      </div>
    </article>
  );
}

export default MessageCard;
