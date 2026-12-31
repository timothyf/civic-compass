import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  ExternalLink,
  KeyRound,
  Mail,
  User,
  X,
} from 'lucide-react';
import {
  createAccountWithEmail,
  resetPasswordByEmail,
  signInWithApple,
  signInWithEmail,
  signInWithFacebook,
  signInWithGoogle,
} from '../firebase';

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function AppleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

function FacebookLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

export default function AuthModal({
  open,
  initialMode = 'signin',
  subtitle,
  onClose,
  onSuccess,
}) {
  const [mode, setMode] = useState(initialMode); // 'signin' | 'signup' | 'reset'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busyProvider, setBusyProvider] = useState(null);
  const [error, setError] = useState(null);
  const [fallbackUrl, setFallbackUrl] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError(null);
    setFallbackUrl(null);
    setInfoMessage(null);
    setBusyProvider(null);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !busyProvider) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busyProvider, onClose]);

  if (!open) return null;

  const handleSocialAuth = async (providerKey, fn) => {
    setBusyProvider(providerKey);
    setError(null);
    setFallbackUrl(null);
    setInfoMessage(null);
    try {
      const res = await fn();
      if (res.redirected) return;
      if (res.user) {
        onSuccess(res.user);
        return;
      }
      if (res.needsExternalBrowser && res.standaloneUrl) {
        setFallbackUrl(res.standaloneUrl);
      }
      setError(res.error || 'Sign-in could not be completed.');
    } finally {
      setBusyProvider(null);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFallbackUrl(null);
    setInfoMessage(null);

    if (mode === 'reset') {
      if (!email.trim()) {
        setError('Enter your email address to receive a password reset link.');
        return;
      }
      setBusyProvider('email');
      try {
        const res = await resetPasswordByEmail(email);
        if (res.sent) {
          setInfoMessage(
            `Password reset link sent to ${email.trim()}. Check your inbox and spam folder.`
          );
        } else {
          setError(res.error || 'Could not send password reset email.');
        }
      } finally {
        setBusyProvider(null);
      }
      return;
    }

    if (mode === 'signup') {
      if (!displayName.trim()) {
        setError('Please enter a display name for your profile.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setBusyProvider('email');
      try {
        const res = await createAccountWithEmail({
          displayName: displayName.trim(),
          email,
          password,
        });
        if (res.user) {
          onSuccess(res.user, { created: true });
          return;
        }
        setError(res.error || 'Could not create your account.');
      } finally {
        setBusyProvider(null);
      }
      return;
    }

    // Sign in with Email & Password
    setBusyProvider('email');
    try {
      const res = await signInWithEmail(email, password);
      if (res.user) {
        onSuccess(res.user);
        return;
      }
      setError(res.error || 'Could not sign in.');
    } finally {
      setBusyProvider(null);
    }
  };

  const isBusy = Boolean(busyProvider);

  return (
    <div
      className="auth-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="auth-modal-card">
        <div className="auth-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-mark" aria-hidden="true">
              <Compass size={18} />
            </div>
            <div>
              <h2 id="auth-modal-title" className="auth-modal-title">
                {mode === 'signup'
                  ? 'Create Account'
                  : mode === 'reset'
                  ? 'Reset Password'
                  : 'Sign In to Civic Compass'}
              </h2>
              <p className="auth-modal-subtitle">
                {subtitle ||
                  'Save your evaluations, compare with friends, and sync across devices.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="expand-btn"
            aria-label="Close sign-in dialog"
            onClick={onClose}
            disabled={isBusy}
          >
            <X size={18} />
          </button>
        </div>

        {mode !== 'reset' && (
          <div className="subtabs" role="tablist">
            <button
              type="button"
              id="auth-tab-signin"
              role="tab"
              aria-selected={mode === 'signin'}
              className={`subtab-btn ${mode === 'signin' ? 'active' : ''}`}
              disabled={isBusy}
              onClick={() => {
                setMode('signin');
                setError(null);
                setInfoMessage(null);
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              id="auth-tab-signup"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`subtab-btn ${mode === 'signup' ? 'active' : ''}`}
              disabled={isBusy}
              onClick={() => {
                setMode('signup');
                setError(null);
                setInfoMessage(null);
              }}
            >
              Create Account
            </button>
          </div>
        )}

        {error && (
          <div className="auth-alert auth-alert-error" role="alert">
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div>{error}</div>
              {fallbackUrl && (
                <a
                  href={fallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    marginTop: 6,
                    fontWeight: 700,
                    textDecoration: 'underline',
                  }}
                >
                  <ExternalLink size={13} />
                  Open in Browser to Sign In
                </a>
              )}
            </div>
          </div>
        )}

        {infoMessage && (
          <div className="auth-alert auth-alert-success" role="status">
            <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>{infoMessage}</div>
          </div>
        )}

        {mode !== 'reset' && (
          <>
            <div className="auth-provider-stack">
              <button
                type="button"
                id="auth-provider-google"
                className="auth-provider-btn auth-provider-google"
                disabled={isBusy}
                onClick={() => handleSocialAuth('google', signInWithGoogle)}
              >
                <GoogleLogo />
                <span>
                  {busyProvider === 'google'
                    ? 'Connecting to Google…'
                    : 'Continue with Google'}
                </span>
              </button>

              <button
                type="button"
                id="auth-provider-apple"
                className="auth-provider-btn auth-provider-apple"
                disabled={isBusy}
                onClick={() => handleSocialAuth('apple', signInWithApple)}
              >
                <AppleLogo />
                <span>
                  {busyProvider === 'apple'
                    ? 'Connecting to Apple…'
                    : 'Continue with Apple'}
                </span>
              </button>

              <button
                type="button"
                id="auth-provider-facebook"
                className="auth-provider-btn auth-provider-facebook"
                disabled={isBusy}
                onClick={() => handleSocialAuth('facebook', signInWithFacebook)}
              >
                <FacebookLogo />
                <span>
                  {busyProvider === 'facebook'
                    ? 'Connecting to Facebook…'
                    : 'Continue with Facebook'}
                </span>
              </button>
            </div>

            <div className="auth-divider" aria-hidden="true">
              <span>or use email &amp; password</span>
            </div>
          </>
        )}

        <form className="form-stack" onSubmit={handleEmailSubmit}>
          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="auth-display-name">Display Name</label>
              <div className="auth-input-wrap">
                <User size={15} className="auth-input-icon" />
                <input
                  id="auth-display-name"
                  className="input auth-input-padded"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  required
                  placeholder="How friends will see you"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email Address</label>
            <div className="auth-input-wrap">
              <Mail size={15} className="auth-input-icon" />
              <input
                id="auth-email"
                className="input auth-input-padded"
                type="email"
                autoComplete="email"
                maxLength={160}
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div className="field">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <label htmlFor="auth-password">Password</label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    className="auth-link-btn"
                    onClick={() => {
                      setMode('reset');
                      setError(null);
                      setInfoMessage(null);
                    }}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="auth-input-wrap">
                <KeyRound size={15} className="auth-input-icon" />
                <input
                  id="auth-password"
                  className="input auth-input-padded"
                  type="password"
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  minLength={6}
                  required
                  placeholder={
                    mode === 'signup' ? 'At least 6 characters' : 'Your password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="auth-confirm-password">Confirm Password</label>
              <div className="auth-input-wrap">
                <KeyRound size={15} className="auth-input-icon" />
                <input
                  id="auth-confirm-password"
                  className="input auth-input-padded"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            id="auth-email-submit-btn"
            className="btn btn-primary"
            disabled={isBusy}
          >
            {busyProvider === 'email'
              ? mode === 'signup'
                ? 'Creating account…'
                : mode === 'reset'
                ? 'Sending reset link…'
                : 'Signing in…'
              : mode === 'signup'
              ? 'Create Account'
              : mode === 'reset'
              ? 'Send Password Reset Link'
              : 'Sign In with Email'}
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMode('signin');
                setError(null);
                setInfoMessage(null);
              }}
            >
              Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
