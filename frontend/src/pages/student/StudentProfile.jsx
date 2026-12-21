import { useState } from 'react';
import { FiCheckCircle, FiMail, FiSave, FiUser } from 'react-icons/fi';
import ChangePasswordCard from '../../components/ChangePasswordCard';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/constants';

export default function StudentProfile() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    email: user?.email || '',
    department: user?.department || 'Student Welfare Cell',
    roll_number: user?.roll_number || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      await updateProfile(form);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="row g-4">
      <div className="col-12 col-lg-4">
        <div className="slf-card text-center">
          <div className="slf-card-body py-4">
            <div className="slf-avatar slf-avatar-lg mx-auto mb-3">
              {getInitials(user)}
            </div>
            <h4 className="fw-bold mb-1">
              {user?.full_name || user?.username}
            </h4>
            <p className="text-muted small mb-2">@{user?.username}</p>
            <span className="slf-badge status-approved">Student Account</span>

            <hr className="my-3" />

            <div className="text-start small d-grid gap-2">
              <div className="d-flex align-items-center gap-2 text-muted">
                <FiMail size={14} />
                <span className="text-dark">{user?.email}</span>
              </div>
              <div className="d-flex align-items-center gap-2 text-muted">
                <FiUser size={14} />
                <span className="text-dark">
                  {user?.department || 'Not specified'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="col-12 col-lg-8">
        <div className="slf-card">
          <div className="slf-card-header">
            <h3 className="slf-card-title">Edit Account Information</h3>
          </div>
          <div className="slf-card-body">
            {error && (
              <div className="alert alert-danger py-2 px-3 small">{error}</div>
            )}
            {message && (
              <div className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2">
                <FiCheckCircle /> {message}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-sm-6">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.first_name}
                    onChange={(e) =>
                      setForm({ ...form, first_name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="col-sm-6">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.last_name}
                    onChange={(e) =>
                      setForm({ ...form, last_name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="col-sm-6">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="col-sm-6">
                  <label className="form-label">Course / Department</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.department}
                    onChange={(e) =>
                      setForm({ ...form, department: e.target.value })
                    }
                  />
                </div>

                <div className="col-sm-6">
                  <label className="form-label">Roll / Enrollment Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.roll_number}
                    onChange={(e) =>
                      setForm({ ...form, roll_number: e.target.value })
                    }
                  />
                </div>

                <div className="col-sm-6">
                  <label className="form-label">Phone Number (Private)</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="+91 ..."
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="d-flex justify-content-end mt-4">
                <button
                  type="submit"
                  className="btn btn-slf-primary d-inline-flex align-items-center gap-2"
                  disabled={saving}
                >
                  <FiSave size={15} />
                  {saving ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <ChangePasswordCard />
      </div>
    </div>
  );
}

