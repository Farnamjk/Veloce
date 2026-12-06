// Login / register.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ApiError } from '../api/client';
import { useAuth } from '../store/AppContext';
import { AsyncButton, BackButton, Reveal } from '../components/ui';

function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="container section-tight">
      <div className="auth-wrap">
        <BackButton to="/" label="Home" />
        <Reveal variant="up">
          <p className="eyebrow">VELOCE</p>
          <h1 style={{ fontSize: 40 }}>{title}</h1>
          <p>{sub}</p>
        </Reveal>
        {/* Signature entrance: the card rises and a brass line draws itself
            across the top — the studio door opening. */}
        <motion.div
          initial={{ opacity: 0.01, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            style={{ height: 3, background: 'var(--brass)', borderRadius: 2, marginBottom: 0 }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.7, delay: 0.25, ease: 'easeOut' }}
          />
          <div className="form-card" style={{ borderTop: 'none', borderTopLeftRadius: 0, borderTopRightRadius: 0 }}>{children}</div>
        </motion.div>
      </div>
    </div>
  );
}

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? 'Wrong email or password.' : err instanceof Error ? err.message : 'Could not sign in.');
    } finally { setLoading(false); }
  };

  return (
    <AuthShell title="Sign in" sub="Welcome back to the studio.">
      <form onSubmit={(e) => void submit(e)}>
        {error && <div className="error-box">{error}</div>}
        <div className="field">
          <label htmlFor="login-email">Email</label>
          <input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="login-password">Password</label>
          <input id="login-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        <AsyncButton loading={loading} className="btn-block">Sign in</AsyncButton>
        <p style={{ marginTop: 20, marginBottom: 0 }}>
          No account yet? <Link to="/register" className="link">Create one →</Link>
        </p>
        <div className="demo-box">
          Demo logins — customer: <code>user@veloce.local</code> / <code>User123!</code><br />
          Admin: <code>admin@veloce.local</code> / <code>Admin123!</code>
        </div>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError('Password needs at least 8 characters, with at least one letter and one digit.');
      return;
    }
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account.');
    } finally { setLoading(false); }
  };

  return (
    <AuthShell title="Create an account" sub="Save configurations, track orders, keep a wishlist.">
      <form onSubmit={(e) => void submit(e)}>
        {error && <div className="error-box">{error}</div>}
        <div className="field">
          <label htmlFor="reg-name">Full name</label>
          <input id="reg-name" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="reg-email">Email</label>
          <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="reg-password">Password</label>
          <input id="reg-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          <div className="hint">At least 8 characters, with at least one letter and one digit.</div>
        </div>
        <AsyncButton loading={loading} className="btn-block">Create account</AsyncButton>
        <p style={{ marginTop: 20, marginBottom: 0 }}>
          Already have an account? <Link to="/login" className="link">Sign in →</Link>
        </p>
      </form>
    </AuthShell>
  );
}
