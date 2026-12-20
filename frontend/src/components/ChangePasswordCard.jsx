import { useState } from 'react';
import { FiCheckCircle, FiEye, FiEyeOff, FiLock } from 'react-icons/fi';
import { changePasswordApi } from '../services/api';

const INITIAL_FORM = {
  current_password: '',
  new_password: '',
  confirm_password: '',
};

export default function ChangePasswordCard() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [visible, setVisible] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (error) setError('');
    if (message) setMessage('');
  };

  const toggleVisibility = (key) => {
    setVisible((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const validate = () => {
    const errs = {};
    if (!form.current_password) {
      errs.current_password = 'Current password is required.';
    }
    if (!form.new_password || form.new_password.length < 8) {
      errs.new_password = 'New password must be at least 8 characters.';
    } else if (form.new_password === form.current_password) {
      errs.new_password =
        'New password must be different from your current password.';
    }
    if (!form.confirm_password) {
      errs.confirm_password = 'Please confirm your new password.';
    } else if (form.new_password !== form.confirm_password) {
      errs.confirm_password = 'New passwords do not match.';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    const errs = validate();
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const data = await changePasswordApi(form);
      setMessage(data?.message || 'Password updated successfully.');
      setForm(INITIAL_FORM);
      setVisible({ current: false, next: false, confirm: false });
    } catch (err) {
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err.message || 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="slf-card mt-4">
      <div className="slf-card-header">
        <h3 className="slf-card-title d-inline-flex align-items-center gap-2">
          <FiLock size={16} /> Change Password
        </h3>
      </div>
      <div className="slf-card-body">
        {error && (
          <div className="alert alert-danger py-2 px-3 small" role="alert">
            {error}
          </div>
        )}
        {message && (
          <div
            className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2"
            role="status"
          >
            <FiCheckCircle /> {message}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="row g-3">
            <div className="col-12">
              <label htmlFor="current-password" className="form-label">
                Current Password
              </label>
              <div className="position-relative">
                <input
                  id="current-password"
                  name="current_password"
                  type={visible.current ? 'text' : 'password'}
                  className={`form-control${
                    fieldErrors.current_password ? ' is-invalid' : ''
                  }`}
                  style={{ paddingRight: '2.4rem' }}
                  placeholder="Enter your current password"
                  value={form.current_password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility('current')}
                  className="btn btn-sm position-absolute end-0 top-50 translate-middle-y text-muted border-0 bg-transparent me-1"
                  aria-label={
                    visible.current
                      ? 'Hide current password'
                      : 'Show current password'
                  }
                >
                  {visible.current ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                </button>
              </div>
              {fieldErrors.current_password && (
                <div className="invalid-feedback d-block">
                  {fieldErrors.current_password}
                </div>
              )}
            </div>

            <div className="col-sm-6">
              <label htmlFor="new-password" className="form-label">
                New Password
              </label>
              <div className="position-relative">
                <input
                  id="new-password"
                  name="new_password"
                  type={visible.next ? 'text' : 'password'}
                  className={`form-control${
                    fieldErrors.new_password ? ' is-invalid' : ''
                  }`}
                  style={{ paddingRight: '2.4rem' }}
                  placeholder="Minimum 8 characters"
                  value={form.new_password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility('next')}
                  className="btn btn-sm position-absolute end-0 top-50 translate-middle-y text-muted border-0 bg-transparent me-1"
                  aria-label={
                    visible.next ? 'Hide new password' : 'Show new password'
                  }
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

            <div className="col-sm-6">
              <label htmlFor="confirm-password" className="form-label">
                Confirm New Password
              </label>
              <div className="position-relative">
                <input
                  id="confirm-password"
                  name="confirm_password"
                  type={visible.confirm ? 'text' : 'password'}
                  className={`form-control${
                    fieldErrors.confirm_password ? ' is-invalid' : ''
                  }`}
                  style={{ paddingRight: '2.4rem' }}
                  placeholder="Re-enter new password"
                  value={form.confirm_password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility('confirm')}
                  className="btn btn-sm position-absolute end-0 top-50 translate-middle-y text-muted border-0 bg-transparent me-1"
                  aria-label={
                    visible.confirm
                      ? 'Hide confirm password'
                      : 'Show confirm password'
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
          </div>

          <div className="d-flex justify-content-end mt-4">
            <button
              type="submit"
              className="btn btn-slf-primary d-inline-flex align-items-center gap-2"
              disabled={saving}
            >
              <FiLock size={15} />
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

