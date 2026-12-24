import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth';
import { Notice } from '../components/States';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/inbox';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      navigate(next, { replace: true });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not sign in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="shell page" style={{ maxWidth: 520 }}>
      <div className="stack-lg">
        <div className="stack">
          <p className="eyebrow">Welcome back</p>
          <h2>Sign in to read your messages</h2>
        </div>

        <form className="card form" onSubmit={submit}>
          <div className="field">
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {error && <Notice tone="error">{error}</Notice>}

          <button className="button button-primary" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="small muted">
          No account yet?{' '}
          <Link className="link-button" to="/signup">
            Create your link
          </Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
