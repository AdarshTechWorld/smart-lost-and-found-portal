import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiCheckCircle, FiUserPlus } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    department: 'MCA — Semester I',
    roll_number: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.first_name.trim()) errs.first_name = 'First name is required.';
    if (!form.last_name.trim()) errs.last_name = 'Last name is required.';
    if (!form.username.trim() || form.username.trim().length < 3) {
      errs.username = 'Username must be at least 3 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!form.password || form.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    if (form.password !== form.confirm_password) {
      errs.confirm_password = 'Passwords do not match.';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const errs = validate();
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        department: form.department,
        roll_number: form.roll_number.trim(),
        password: form.password,
      });
      setSuccess('Account created successfully! Redirecting to sign in...');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(
        err.response?.data?.email?.[0] ||
          err.response?.data?.username?.[0] ||
          err.message ||
          'Registration failed. Please check your details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-card auth-card-wide">
      <h2 className="auth-card-title">Student Registration</h2>
      <p className="auth-card-subtitle">
        Create your student account to report lost or found campus belongings.
      </p>

      {error && (
        <div className="alert alert-danger py-2 px-3 small" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div
          className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2"
          role="status"
        >
          <FiCheckCircle />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-3">
          <div className="col-sm-6">
            <label className="form-label">First Name</label>
            <input
              type="text"
              name="first_name"
              className={`form-control ${fieldErrors.first_name ? 'is-invalid' : ''}`}
              placeholder="e.g. Adarsh"
              value={form.first_name}
              onChange={handleChange}
            />
            {fieldErrors.first_name && (
              <div className="invalid-feedback">{fieldErrors.first_name}</div>
            )}
          </div>

          <div className="col-sm-6">
            <label className="form-label">Last Name</label>
            <input
              type="text"
              name="last_name"
              className={`form-control ${fieldErrors.last_name ? 'is-invalid' : ''}`}
              placeholder="e.g. Sharma"
              value={form.last_name}
              onChange={handleChange}
            />
            {fieldErrors.last_name && (
              <div className="invalid-feedback">{fieldErrors.last_name}</div>
            )}
          </div>

          <div className="col-sm-6">
            <label className="form-label">Username</label>
            <input
              type="text"
              name="username"
              className={`form-control ${fieldErrors.username ? 'is-invalid' : ''}`}
              placeholder="e.g. adarsh_mca"
              value={form.username}
              onChange={handleChange}
            />
            {fieldErrors.username && (
              <div className="invalid-feedback">{fieldErrors.username}</div>
            )}
          </div>

          <div className="col-sm-6">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              name="email"
              className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
              placeholder="you@imr.edu.in"
              value={form.email}
              onChange={handleChange}
            />
            {fieldErrors.email && (
              <div className="invalid-feedback">{fieldErrors.email}</div>
            )}
          </div>

          <div className="col-sm-6">
            <label className="form-label">Course / Department</label>
            <select
              name="department"
              className="form-select"
              value={form.department}
              onChange={handleChange}
            >
              <option>MCA — Semester I</option>
              <option>MCA — Semester II</option>
              <option>MCA — Semester III</option>
              <option>MCA — Semester IV</option>
              <option>MBA — Semester I</option>
              <option>MBA — Semester II</option>
              <option>BCA</option>
              <option>BBA</option>
            </select>
          </div>

          <div className="col-sm-6">
            <label className="form-label">Roll / Enrollment No. (Optional)</label>
            <input
              type="text"
              name="roll_number"
              className="form-control"
              placeholder="e.g. IMR-MCA-2026-019"
              value={form.roll_number}
              onChange={handleChange}
            />
          </div>

          <div className="col-sm-6">
            <label className="form-label">Password</label>
            <input
              type="password"
              name="password"
              className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
              placeholder="Minimum 8 characters"
              value={form.password}
              onChange={handleChange}
            />
            {fieldErrors.password && (
              <div className="invalid-feedback">{fieldErrors.password}</div>
            )}
          </div>

          <div className="col-sm-6">
            <label className="form-label">Confirm Password</label>
            <input
              type="password"
              name="confirm_password"
              className={`form-control ${fieldErrors.confirm_password ? 'is-invalid' : ''}`}
              placeholder="Re-enter password"
              value={form.confirm_password}
              onChange={handleChange}
            />
            {fieldErrors.confirm_password && (
              <div className="invalid-feedback">{fieldErrors.confirm_password}</div>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-slf-primary w-100 mt-4 d-flex align-items-center justify-content-center gap-2"
          disabled={submitting}
        >
          <FiUserPlus size={16} />
          {submitting ? 'Creating Account...' : 'Register Student Account'}
        </button>
      </form>

      <p className="text-center small text-muted mt-3 mb-0">
        Already have an account?{' '}
        <Link
          to="/login"
          className="fw-semibold"
          style={{ color: 'var(--slf-navy)' }}
        >
          Sign in here
        </Link>
      </p>
    </div>
  );
}

