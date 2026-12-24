import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Notice } from '../components/States';

export function SignupPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Use at least 8 characters with no spaces.');
      return;
    }

    setBusy(true);
    try {
      const result = await api.register(fullName.trim(), email.trim(), password);
      navigate(`/verify?email=${encodeURIComponent(email.trim())}`, {
        state: { devOtp: result.data.devOtp },
      });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not create the account');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="shell page" style={{ maxWidth: 520 }}>
      <div className="stack-lg">
        <div className="stack">
          <p className="eyebrow">Create your link</p>
          <h2>One link, and people can finally tell you things</h2>
        </div>

        <form className="card form" onSubmit={submit}>
          <div className="field">
            <label className="label" htmlFor="name">
              Name
            </label>
            <input
              id="name"
              className="input"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Mona Hassan"
              required
            />
          </div>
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
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <span className="small muted">At least 8 characters, no spaces.</span>
          </div>

          {error && <Notice tone="error">{error}</Notice>}

          <button className="button button-primary" type="submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </button>
        </form>

        <p className="small muted">
          Already have one?{' '}
          <Link className="link-button" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default SignupPage;
