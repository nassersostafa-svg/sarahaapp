import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="shell page">
      <p className="eyebrow">404</p>
      <h1 style={{ fontSize: 'clamp(30px, 4vw, 44px)' }}>That page does not exist</h1>
      <p className="lede" style={{ marginTop: 12 }}>
        The link may be old. Start from the home page.
      </p>
      <p style={{ marginTop: 24 }}>
        <Link className="button button-primary" to="/">
          Back home
        </Link>
      </p>
    </div>
  );
}

export default NotFoundPage;
