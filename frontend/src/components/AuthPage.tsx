import { useState } from 'react';
import { login as loginRequest, register as registerRequest } from '../api';
import type { AuthUser } from '../types';

type Props = {
  onLogin: (token: string, user: AuthUser) => void;
};

export default function AuthPage({ onLogin }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);

    try {
      if (mode === 'register') {
        await registerRequest(email, password);
        setMessage('Paskyra sukurta. Dabar gali prisijungti.');
        setMode('login');
        setPassword('');
        return;
      }

      const result = await loginRequest(email, password);
      onLogin(result.token, result.user);
    } catch (caught: unknown) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function switchMode(): void {
    setMode(mode === 'login' ? 'register' : 'login');
    setError(null);
    setMessage(null);
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-text">
            Price<strong>Compare</strong>
          </span>
        </div>

        <h1>{mode === 'login' ? 'Prisijunk' : 'Sukurk paskyrą'}</h1>
        <p className="muted">
          {mode === 'login'
            ? 'Prisijunk, kad matytum prekių kainas visuose prekybos centruose.'
            : 'Registracija užtrunka kelias sekundes.'}
        </p>

        <form className="form" onSubmit={submit}>
          <label>
            El. paštas
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              autoFocus
            />
          </label>

          <label>
            Slaptažodis
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
            {mode === 'register' && (
              <span className="muted tiny">Bent 8 simboliai.</span>
            )}
          </label>

          <button type="submit" className="primary wide" disabled={busy}>
            {busy ? 'Palauk…' : mode === 'login' ? 'Prisijungti' : 'Registruotis'}
          </button>
        </form>

        {message && <p className="alert good">{message}</p>}
        {error && <p className="alert error">{error}</p>}

        <p className="auth-switch">
          {mode === 'login' ? 'Neturi paskyros?' : 'Jau turi paskyrą?'}{' '}
          <button type="button" className="link" onClick={switchMode}>
            {mode === 'login' ? 'Registruokis' : 'Prisijunk'}
          </button>
        </p>
      </div>
    </div>
  );
}
