import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api, tokens } from '../api';
import { useAuth } from '../auth';
import { Notice } from '../components/States';

export function VerifyPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const email = params.get('email') || '';
  const hint = (location.state as { devOtp?: string } | null)?.devOtp;

  const [otp, setOtp] = useState(hint ?? '');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await api.verify(email, otp.trim());
      tokens.save(result.data);
      await refreshUser();
      navigate('/inbox', { replace: true });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'That code did not work');
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    try {
      const result = await api.resendCode(email);
      setNotice(result.data.devOtp ? `A new code was sent. Local code: ${result.data.devOtp}` : 'A new code was sent.');
      if (result.data.devOtp) setOtp(result.data.devOtp);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not send another code');
    }
  };

  return (
    <div className="shell page" style={{ maxWidth: 520 }}>
      <div className="stack-lg">
        <div className="stack">
          <p className="eyebrow">One more step</p>
          <h2>Enter the code we sent to {email || 'your email'}</h2>
        </div>

        <form className="card form" onSubmit={submit}>
          <div className="field">
            <label className="label" htmlFor="otp">
              Six digit code
            </label>
            <input
              id="otp"
              className="input"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
              required
            />
          </div>

          {hint && (
            <Notice>
              Email is not configured on this server, so the code is shown here instead of sent: <strong>{hint}</strong>
            </Notice>
          )}
          {notice && <Notice tone="success">{notice}</Notice>}
          {error && <Notice tone="error">{error}</Notice>}

          <button className="button button-primary" type="submit" disabled={busy || otp.length !== 6}>
            {busy ? 'Checking…' : 'Confirm and sign in'}
          </button>
        </form>

        <p className="small muted">
          Nothing arrived?{' '}
          <button type="button" className="link-button" onClick={resend}>
            Send another code
          </button>
          {' · '}
          <Link className="link-button" to="/signup">
            Use a different email
          </Link>
        </p>
      </div>
    </div>
  );
}

export default VerifyPage;
