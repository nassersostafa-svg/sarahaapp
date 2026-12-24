import { Link } from 'react-router-dom';
import { useAuth } from '../auth';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="shell">
      <section className="hero">
        <p className="eyebrow">Anonymous messages</p>
        <h1>One link. Everyone can write to you. Nobody signs their name.</h1>
        <p className="lede">
          Share your Saraha link anywhere. Friends, strangers and that one person who never says
          anything will send you what they actually think. You read it. You never learn who wrote it.
        </p>
        <div className="hero-actions">
          {user ? (
            <>
              <Link className="button button-primary" to="/inbox">
                Open your inbox
              </Link>
              <Link className="button" to={`/u/${user._id}`}>
                Your link
              </Link>
            </>
          ) : (
            <>
              <Link className="button button-primary" to="/signup">
                Create your link
              </Link>
              <Link className="button" to="/login">
                I already have one
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="hero-figure" aria-label="Example messages">
        <div className="hero-card">
          <p className="small muted">Today</p>
          <p>You are the only person in that room who noticed I was quiet.</p>
        </div>
        <div className="hero-card">
          <p className="small muted">Yesterday</p>
          <p>I still have the note you left on my desk. I never told you.</p>
        </div>
        <div className="hero-card">
          <p className="small muted">Three days ago</p>
          <p>Thank you for answering at 2am. It mattered more than you know.</p>
        </div>
      </section>

      <section className="steps">
        <div className="stack">
          <span className="step-number">01</span>
          <h3>Make a link</h3>
          <p className="copy small">Sign up with an email and you get a short profile link of your own.</p>
        </div>
        <div className="stack">
          <span className="step-number">02</span>
          <h3>Put it anywhere</h3>
          <p className="copy small">Your story, a group chat, a slide at the end of a talk. No account needed to write.</p>
        </div>
        <div className="stack">
          <span className="step-number">03</span>
          <h3>Read the inbox</h3>
          <p className="copy small">Text and photos arrive unsigned. Only you can see them.</p>
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
