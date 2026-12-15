import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getDemoAccounts } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { ROLE_HOME } from '../utils/role.js';

// Login for students (NIM) and SDC staff (email). There is no registration:
// accounts are created by SDC with the server scripts.
export default function Login() {
  const { status, role, reason, login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const passwordRef = useRef(null);
  const { data: demoAccounts } = useApi(getDemoAccounts);

  useEffect(() => { document.title = 'Login · Lost & Found SDC'; }, []);

  if (status === 'in') return <Navigate to={ROLE_HOME[role]} replace />;

  async function onSubmit(ev) {
    ev.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Enter your Student ID or email and your password.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const account = await login(identifier.trim(), password);
      navigate(ROLE_HOME[account.role], { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid ID or password');
      setPassword('');
      setSubmitting(false);
      passwordRef.current?.focus();
    }
  }

  function pickDemo(id) {
    setIdentifier(id);
    setPassword('');
    setError('');
    passwordRef.current?.focus();
  }

  return (
    <div className="login-page">
      <div className="login-main">
        <form className="login-card" onSubmit={onSubmit} noValidate aria-labelledby="login-title">
          <img src="/assets/binus-logo.png" alt="BINUS University" className="login-logo" />
          <div className="login-head">
            <h1 id="login-title">Lost &amp; Found SDC</h1>
            <p className="muted">Log in with your Student ID or email.</p>
          </div>

          {reason === 'expired' && !error && (
            <p className="notice" role="status">Your session has ended. Please log in again.</p>
          )}
          {error && <p className="error-box" role="alert">{error}</p>}

          <div className="field">
            <label htmlFor="login-id">Student ID / Email</label>
            <input id="login-id" className="input" type="text" autoComplete="username" autoCapitalize="none"
              spellCheck={false} maxLength={100} placeholder="Example: 2900000001 or name@binus.example"
              value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoFocus />
          </div>

          <div className="field">
            <label htmlFor="login-pw">Password</label>
            <div className="password-wrap">
              <input id="login-pw" ref={passwordRef} className="input" type={showPassword ? 'text' : 'password'}
                autoComplete="current-password" maxLength={200}
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="password-toggle" aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg login-btn" disabled={submitting}>
            {submitting ? 'LOGGING IN…' : 'LOGIN'}
          </button>
          <p className="login-help muted">No account or forgot your password? Contact SDC.</p>
        </form>

        {demoAccounts?.length > 0 && (
          <section className="demo-panel" aria-labelledby="demo-title">
            <h2 id="demo-title">Demo accounts</h2>
            <p className="muted">Click one to fill in the ID, then type its password.</p>
            <ul>
              {demoAccounts.map((a) => (
                <li key={a.id}>
                  <button type="button" className="demo-account" onClick={() => pickDemo(a.id)}>
                    <span className="demo-name">{a.name}</span>
                    <span className="demo-id">{a.id}</span>
                    <span className={`badge ${a.role === 'staff' ? 'badge-orange' : 'badge-blue'}`}>
                      {a.role === 'staff' ? 'SDC Staff' : 'Student'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <img src="/assets/mascot.png" alt="" className="login-mascot" />
    </div>
  );
}
