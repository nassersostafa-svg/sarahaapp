import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, mediaUrl } from '../api';
import type { Profile } from '../api';
import { useAuth } from '../auth';
import { Avatar } from '../components/Avatar';
import { Composer } from '../components/Composer';
import { EmptyState, Notice, SkeletonList } from '../components/States';
import { titleCase } from '../format';

export function ProfilePage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setProfile(null);
    setError(null);

    api
      .profile(id)
      .then((result) => {
        if (active) setProfile(result.data);
      })
      .catch((problem) => {
        if (active) setError(problem instanceof Error ? problem.message : 'Profile not found');
      });

    return () => {
      active = false;
    };
  }, [id]);

  const shareUrl = `${window.location.origin}/u/${id}`;

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }, [shareUrl]);

  if (error) {
    return (
      <div className="shell page">
        <EmptyState
          title="This profile does not exist"
          body="The link may be old, or the account may have been deleted."
          action={
            <Link className="button" to="/">
              Back home
            </Link>
          }
        />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="shell page">
        <div className="stack-lg">
          <div className="profile-head">
            <span className="avatar" />
            <div className="profile-title stack" style={{ gap: 8 }}>
              <span className="skeleton-line" style={{ width: 180 }} />
              <span className="skeleton-line" style={{ width: 120 }} />
            </div>
          </div>
          <SkeletonList count={2} />
        </div>
      </div>
    );
  }

  const isMe = user?._id === profile._id;
  const displayName = titleCase(profile.fullName);

  return (
    <div className="shell page">
      <div className="profile-head">
        <Avatar name={profile.fullName} src={profile.profile ? mediaUrl(profile.profile.secure_url) : null} />
        <div className="profile-title">
          <h2>{displayName}</h2>
          <p className="small muted">
            {profile.messageCount === 1 ? '1 message' : `${profile.messageCount} messages`} · joined{' '}
            {new Date(profile.joinedAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="profile-grid">
        <div className="stack-lg">
          {isMe ? (
            <div className="card stack">
              <h3>This is your profile</h3>
              <p className="copy small">
                This is what everyone else sees. Messages people send you land in your inbox.
              </p>
              <div>
                <Link className="button button-primary" to="/inbox">
                  Open your inbox
                </Link>
              </div>
            </div>
          ) : (
            <Composer receiverId={profile._id} receiverName={displayName.split(' ')[0]} />
          )}

          <p className="small muted">
            Messages are stored without the sender's name. Nothing about who wrote is kept.
          </p>
        </div>

        <aside className="share">
          <p className="eyebrow">Share this link</p>
          <div className="share-value">
            <code>{shareUrl}</code>
          </div>
          <button className="button" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <p className="small muted">Anyone with the link can send a message, signed out and unsigned.</p>
          {copied && <Notice tone="success">Link copied to your clipboard.</Notice>}
        </aside>
      </div>
    </div>
  );
}

export default ProfilePage;
