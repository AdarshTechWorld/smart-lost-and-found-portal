import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowLeft,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiKey,
  FiLock,
  FiMail,
} from 'react-icons/fi';
import {
  forgotPasswordApi,
  resetPasswordApi,
  verifyResetCodeApi,
} from '../../services/api';

const STEPS = {
  EMAIL: 'email',
  CODE: 'code',
  RESET: 'reset',
  DONE: 'done',
};

export default function ForgotPassword() {
  const [step, setStep] = useState(STEPS.EMAIL);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [passwords, setPasswords] = useState({
    new_password: '',
    confirm_password: '',
  });
  const [visible, setVisible] = useState({ next: false, confirm: false });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSendCode = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setMessage('');
    setFieldErrors({});

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPasswordApi(trimmedEmail);
      setEmail(res.email || trimmedEmail);
      setCode('');
      setResetToken('');
      setMessage(res.message);
      setStep(STEPS.CODE);
    } catch (err) {
      setError(err.message || 'Unable to process request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setFieldErrors({});

    const cleanedCode = code.trim();
    if (!/^\d{6}$/.test(cleanedCode)) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyResetCodeApi({ email, code: cleanedCode });
      setResetToken(res.reset_token);
      setMessage(res.message);
      setStep(STEPS.RESET);
    } catch (err) {
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const errs = {};
    if (!passwords.new_password || passwords.new_password.length < 8) {
      errs.new_password = 'Password must be at least 8 characters.';
    }
    if (!passwords.confirm_password) {
      errs.confirm_password = 'Please confirm your new password.';
    } else if (passwords.new_password !== passwords.confirm_password) {
      errs.confirm_password = 'Passwords do not match.';
    }

    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await resetPasswordApi({
        email,
        reset_token: resetToken,
        new_password: passwords.new_password,
        confirm_password: passwords.confirm_password,
      });
      setMessage(res.message);
      setPasswords({ new_password: '', confirm_password: '' });
      setResetToken('');
      setStep(STEPS.DONE);
    } catch (err) {
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (error) setError('');
  };

  const subtitle = {
    [STEPS.EMAIL]:
      'Enter your registered email address to receive a 6-digit verification code.',
    [STEPS.CODE]: `Enter the 6-digit verification code sent to ${email} and the admin email.`,
    [STEPS.RESET]:
      'Code verified! Create a new password for your account below.',
    [STEPS.DONE]:
      'Your password has been updated. You can now sign in with your new password.',
  }[step];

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
      <p className="auth-card-subtitle">{subtitle}</p>

      {error && (
        <div className="alert alert-danger py-2 px-3 small" role="alert">
          {error}
        </div>
      )}

      {message && step !== STEPS.DONE && (
        <div
          className="alert alert-success py-2 px-3 small d-flex align-items-start gap-2"
          role="status"
        >
          <FiCheckCircle className="flex-shrink-0 mt-1" />
          <span>{message}</span>
        </div>
      )}

      {step === STEPS.EMAIL && (
        <form onSubmit={handleSendCode} noValidate>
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
                autoComplete="email"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-slf-primary w-100"
            disabled={submitting}
          >
            {submitting ? 'Sending Code...' : 'Send Verification Code'}
          </button>
        </form>
      )}

      {step === STEPS.CODE && (
        <form onSubmit={handleVerifyCode} noValidate>
          <div className="mb-3">
            <label htmlFor="reset-code" className="form-label">
              6-Digit Verification Code
            </label>
            <div className="position-relative">
              <FiKey
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                }}
              />
              <input
                id="reset-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className={`form-control${
                  fieldErrors.code ? ' is-invalid' : ''
                }`}
                style={{
                  paddingLeft: '2.25rem',
                  letterSpacing: '0.28em',
                  fontWeight: 600,
                }}
                placeholder="000000"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                autoComplete="one-time-code"
                required
              />
            </div>
            {fieldErrors.code && (
              <div className="invalid-feedback d-block">{fieldErrors.code}</div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-slf-primary w-100"
            disabled={submitting}
          >
            {submitting ? 'Verifying...' : 'Verify Code'}
          </button>

          <div className="d-flex justify-content-between align-items-center mt-3 small">
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-muted text-decoration-none"
              onClick={() => {
                setStep(STEPS.EMAIL);
                setCode('');
                setError('');
                setMessage('');
              }}
              disabled={submitting}
            >
              Change email
            </button>
            <button
              type="button"
              className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
              style={{ color: 'var(--slf-navy)' }}
              onClick={handleSendCode}
              disabled={submitting}
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {step === STEPS.RESET && (
        <form onSubmit={handleResetPassword} noValidate>
          <div className="mb-3">
            <label htmlFor="reset-new-password" className="form-label">
              New Password
            </label>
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
                id="reset-new-password"
                name="new_password"
                type={visible.next ? 'text' : 'password'}
                className={`form-control${
                  fieldErrors.new_password ? ' is-invalid' : ''
                }`}
                style={{ paddingLeft: '2.25rem', paddingRight: '2.4rem' }}
                placeholder="Minimum 8 characters"
                value={passwords.new_password}
                onChange={handlePasswordChange}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() =>
                  setVisible((prev) => ({ ...prev, next: !prev.next }))
                }
                className="btn btn-sm position-absolute end-0 top-50 translate-middle-y text-muted border-0 bg-transparent me-1"
                aria-label={visible.next ? 'Hide password' : 'Show password'}
              >
                {visible.next ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
            {fieldErrors.new_password ? (
              <div className="invalid-feedback d-block">
                {fieldErrors.new_password}
              </div>
            ) : (
              <div className="form-text">
                Use at least 8 characters and avoid common passwords.
              </div>
            )}
          </div>

          <div className="mb-3">
            <label htmlFor="reset-confirm-password" className="form-label">
              Confirm New Password
            </label>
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
                id="reset-confirm-password"
                name="confirm_password"
                type={visible.confirm ? 'text' : 'password'}
                className={`form-control${
                  fieldErrors.confirm_password ? ' is-invalid' : ''
                }`}
                style={{ paddingLeft: '2.25rem', paddingRight: '2.4rem' }}
                placeholder="Re-enter new password"
                value={passwords.confirm_password}
                onChange={handlePasswordChange}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() =>
                  setVisible((prev) => ({ ...prev, confirm: !prev.confirm }))
                }
                className="btn btn-sm position-absolute end-0 top-50 translate-middle-y text-muted border-0 bg-transparent me-1"
                aria-label={
                  visible.confirm ? 'Hide confirm password' : 'Show confirm password'
                }
              >
                {visible.confirm ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
            {fieldErrors.confirm_password && (
              <div className="invalid-feedback d-block">
                {fieldErrors.confirm_password}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-slf-primary w-100"
            disabled={submitting}
          >
            {submitting ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>
      )}

      {step === STEPS.DONE && (
        <div>
          <div
            className="alert alert-success py-2 px-3 small d-flex align-items-start gap-2"
            role="status"
          >
            <FiCheckCircle className="flex-shrink-0 mt-1" />
            <span>
              {message ||
                'Password reset successfully. You can now sign in with your new password.'}
            </span>
          </div>
          <Link to="/login" className="btn btn-slf-primary w-100">
            Go to Sign In
          </Link>
        </div>
      )}
    </div>
  );
}
