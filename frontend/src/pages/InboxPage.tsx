import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { Inbox } from '../api';
import { useAuth } from '../auth';
import { MessageCard } from '../components/MessageCard';
import { EmptyState, Notice, SkeletonList } from '../components/States';

export function InboxPage() {
  const { user } = useAuth();
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .inbox(1)
      .then((result) => {
        if (active) setInbox(result.data);
      })
      .catch((problem) => {
        if (active) setError(problem instanceof Error ? problem.message : 'Could not load your inbox');
      });
    return () => {
      active = false;
    };
  }, []);

  const loadMore = async () => {
    if (!inbox) return;
    setLoadingMore(true);
    try {
      const result = await api.inbox(inbox.page + 1, inbox.limit);
      setInbox({ ...result.data, messages: [...inbox.messages, ...result.data.messages] });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not load more messages');
    } finally {
      setLoadingMore(false);
    }
  };

  if (error) {
    return (
      <div className="shell page">
        <Notice tone="error">{error}</Notice>
      </div>
    );
  }

  return (
    <div className="shell page">
      <div className="toolbar">
        <div>
          <p className="eyebrow">Inbox</p>
          <h1 style={{ fontSize: 'clamp(30px, 4vw, 42px)' }}>
            {inbox ? `${inbox.total} ${inbox.total === 1 ? 'message' : 'messages'}` : 'Your messages'}
          </h1>
        </div>
        {user && (
          <Link className="button" to={`/u/${user._id}`}>
            Share your link
          </Link>
        )}
      </div>

      {!inbox && <SkeletonList count={4} />}

      {inbox && inbox.messages.length === 0 && (
        <EmptyState
          title="Nothing here yet"
          body="Share your link and the first message will land here. Nobody will know who sent it."
          action={
            user ? (
              <Link className="button button-primary" to={`/u/${user._id}`}>
                Copy your link
              </Link>
            ) : undefined
          }
        />
      )}

      {inbox && inbox.messages.length > 0 && (
        <div className="message-list">
          {inbox.messages.map((message) => (
            <MessageCard key={message._id} message={message} />
          ))}
        </div>
      )}

      {inbox && inbox.page < inbox.pages && (
        <div style={{ marginTop: 24 }}>
          <button className="button" type="button" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Loading…' : 'Load older messages'}
          </button>
        </div>
      )}
    </div>
  );
}

export default InboxPage;
