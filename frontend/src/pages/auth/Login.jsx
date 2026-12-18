import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowRight, FiEye, FiEyeOff, FiLock, FiUser } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import {
  DEMO_CREDENTIALS,
  ROLES,
  getUserRole,
} from '../../utils/constants';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.username.trim() || !form.password) {
      setError('Please enter your username (or email) and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({
        username: form.username.trim(),
        password: form.password,
      });
      const role = getUserRole(data?.user);
      navigate(
        role === ROLES.ADMIN ? '/admin/dashboard' : '/student/dashboard',
        { replace: true }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Login failed. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setForm({ username: account.username, password: account.password });
    setError('');
  };

  return (
    <div className="auth-card">
      <h2 className="auth-card-title">Welcome back</h2>
      <p className="auth-card-subtitle">
        Sign in with your campus account to report items or manage claims.
      </p>

      {error && (
        <div className="alert alert-danger py-2 px-3 small" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="login-username" className="form-label">
            Username or College Email
          </label>
          <div className="position-relative">
            <FiUser
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
              }}
            />
            <input
              id="login-username"
              type="text"
              className="form-control"
              style={{ paddingLeft: '2.25rem' }}
              placeholder="e.g. adarsh or adarsh@imr.edu.in"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              autoComplete="username"
              required
            />
          </div>
        </div>

        <div className="mb-2">
          <div className="d-flex align-items-center justify-content-between mb-1">
            <label htmlFor="login-password" className="form-label mb-0">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="small fw-medium"
              style={{ color: 'var(--slf-burgundy)' }}
            >
              Forgot password?
            </Link>
          </div>
          <div className="position-relative">
            <FiLock
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
              }}
            />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              style={{ paddingLeft: '2.25rem', paddingRight: '2.4rem' }}
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="btn btn-sm position-absolute end-0 top-50 translate-middle-y text-muted border-0 bg-transparent me-1"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-slf-primary w-100 mt-3 d-flex align-items-center justify-content-center gap-2"
          disabled={submitting}
        >
          {submitting ? 'Signing in...' : 'Sign In'}
          {!submitting && <FiArrowRight size={16} />}
        </button>
      </form>

      <p className="text-center small text-muted mt-3 mb-0">
        New student?{' '}
        <Link
          to="/register"
          className="fw-semibold"
          style={{ color: 'var(--slf-navy)' }}
        >
          Create a student account
        </Link>
      </p>

      <div className="auth-demo-box">
        <div className="auth-demo-label">Seeded Demo Accounts (Quick Fill)</div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-slf-outline btn-sm flex-fill"
            onClick={() => fillDemo(DEMO_CREDENTIALS.student)}
          >
            Student (<code>adarsh</code>)
          </button>
          <button
            type="button"
            className="btn btn-slf-outline btn-sm flex-fill"
            onClick={() => fillDemo(DEMO_CREDENTIALS.admin)}
          >
            Admin (<code>admin</code>)
          </button>
        </div>
        <div className="text-center text-muted mt-2" style={{ fontSize: '0.73rem' }}>
          Password for both demo accounts: <code>password123</code>
        </div>
      </div>
    </div>
  );
}

