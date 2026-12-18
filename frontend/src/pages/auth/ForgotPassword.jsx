import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle, FiMail } from 'react-icons/fi';
import { forgotPasswordApi } from '../../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPasswordApi(email.trim());
      setMessage(res.message);
    } catch (err) {
      setError(err.message || 'Unable to process request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-card">
      <Link
        to="/login"
        className="small fw-medium d-inline-flex align-items-center gap-1 text-muted mb-3"
      >
        <FiArrowLeft size={14} />
        Back to sign in
      </Link>

      <h2 className="auth-card-title">Reset your password</h2>
      <p className="auth-card-subtitle">
        Enter the email address associated with your campus account to receive
        password reset guidance.
      </p>

      {error && (
        <div className="alert alert-danger py-2 px-3 small" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div
          className="alert alert-success py-2 px-3 small d-flex align-items-start gap-2"
          role="status"
        >
          <FiCheckCircle className="flex-shrink-0 mt-1" />
          <span>{message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="reset-email" className="form-label">
            Registered Email Address
          </label>
          <div className="position-relative">
            <FiMail
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
              }}
            />
            <input
              id="reset-email"
              type="email"
              className="form-control"
              style={{ paddingLeft: '2.25rem' }}
              placeholder="you@imr.edu.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-slf-primary w-100"
          disabled={submitting}
        >
          {submitting ? 'Sending Request...' : 'Send Reset Instructions'}
        </button>
      </form>
    </div>
  );
}

