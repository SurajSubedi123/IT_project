import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '../api';

function PasswordField({ label, id, name = 'password', autoComplete }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="password-field">
        <input id={id} name={name}
          type={visible ? 'text' : 'password'} autoComplete={autoComplete} required maxLength={128} />
        <button type="button" onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Hide ' + label.toLowerCase() : 'Show ' + label.toLowerCase()}>
          <Icon size={16} />
        </button>
      </div>
    </div>
  );
}

export default function LoginPage({ initialForm, onSignedIn }) {
  const [submitting, setSubmitting] = useState('');
  const [error, setError] = useState(null);
  const emailField = useRef(null);
  const nameField = useRef(null);

  useEffect(() => {
    if (initialForm === 'login') emailField.current.focus();
    if (initialForm === 'signup') nameField.current.focus();
  }, [initialForm]);

  async function submit(event, action) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSubmitting(action);
    setError(null);
    try {
      const data = await api(action, fields);
      onSignedIn(data.user);
    } catch (err) {
      setError({ action, message: err.message });
    } finally {
      setSubmitting('');
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-panel" aria-labelledby="login-title">
        <h1 id="login-title">Welcome back</h1>
        <form onSubmit={event => submit(event, 'login')}>
          {error?.action === 'login' && <p className="page-error" role="alert">{error.message}</p>}
          <div className="auth-field">
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" ref={emailField} name="email" type="email" autoComplete="username" required maxLength={150} />
          </div>
          <PasswordField label="Password" id="login-password" autoComplete="current-password" />
          <button className="action-btn auth-login" disabled={Boolean(submitting)}>
            {submitting === 'login' ? 'Logging in…' : 'Log In'}
          </button>
          <button className="auth-link" type="button" onClick={() => nameField.current.focus()}>
            New student? Create an account →
          </button>
        </form>
      </section>
      <section className="auth-panel" aria-labelledby="signup-title">
        <h2 id="signup-title">Create student account</h2>
        <form onSubmit={event => submit(event, 'signup')}>
          {error?.action === 'signup' && <p className="page-error" role="alert">{error.message}</p>}
          <div className="auth-field">
            <label htmlFor="signup-name">Full name</label>
            <input id="signup-name" ref={nameField} name="name" autoComplete="name" required maxLength={150} placeholder="Enter your full name" />
          </div>
          <div className="auth-field">
            <label htmlFor="signup-email">Student email</label>
            <input id="signup-email" name="email" type="email" autoComplete="username" required maxLength={150} placeholder="Enter your student email" />
          </div>
          <PasswordField label="Create password" id="signup-password" autoComplete="new-password" />
          <PasswordField label="Confirm password" id="signup-confirm" name="confirmPassword" autoComplete="new-password" />
          <button className="action-btn auth-signup" disabled={Boolean(submitting)}>
            {submitting === 'signup' ? 'Creating account…' : 'Sign Up'}
          </button>
        </form>
      </section>
    </div>
  );
}
