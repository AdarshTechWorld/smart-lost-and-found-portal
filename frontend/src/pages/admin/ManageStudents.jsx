import { useEffect, useState } from 'react';
import { FiSearch, FiUsers } from 'react-icons/fi';
import { getStudentsApi, toggleStudentActiveApi } from '../../services/api';
import { formatDate, getInitials } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';

export default function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getStudentsApi()
      .then((res) => {
        if (active) setStudents(Array.isArray(res) ? res : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggle = async (student) => {
    await toggleStudentActiveApi(student.id);
    setStudents((prev) =>
      prev.map((s) =>
        s.id === student.id ? { ...s, is_active: s.is_active === false } : s
      )
    );
  };

  const filtered = students.filter((s) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      (s.full_name || '').toLowerCase().includes(q) ||
      (s.username || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.department || '').toLowerCase().includes(q) ||
      (s.roll_number || '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>Registered Students</h2>
          <p>
            View student accounts, their submitted report/claim activity, and
            manage account access.
          </p>
        </div>
      </div>

      <div className="search-bar-card">
        <div className="position-relative" style={{ maxWidth: 420 }}>
          <FiSearch
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#64748b',
            }}
          />
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: '2.25rem' }}
            placeholder="Search by name, email, roll no., or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <PageLoader message="Loading student directory..." />
      ) : filtered.length === 0 ? (
        <div className="slf-card slf-empty-state">
          <div className="slf-empty-icon">
            <FiUsers />
          </div>
          <h5 className="fw-bold">No students found</h5>
          <p className="small mb-0">Try a different search keyword.</p>
        </div>
      ) : (
        <div className="slf-card">
          <div className="table-responsive">
            <table className="table slf-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Department / Roll No.</th>
                  <th>Reports</th>
                  <th>Claims</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((student) => {
                  const isActive = student.is_active !== false;
                  return (
                    <tr key={student.id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="slf-avatar">
                            {getInitials(student)}
                          </span>
                          <div>
                            <div className="fw-semibold">
                              {student.full_name || student.username}
                            </div>
                            <div
                              className="text-muted"
                              style={{ fontSize: '0.75rem' }}
                            >
                              {student.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="small">
                        <div>{student.department || '—'}</div>
                        <div
                          className="text-muted"
                          style={{ fontSize: '0.74rem' }}
                        >
                          {student.roll_number || 'No roll no.'}
                        </div>
                      </td>
                      <td className="small fw-semibold">
                        {student.reports_count ?? 0}
                      </td>
                      <td className="small fw-semibold">
                        {student.claims_count ?? 0}
                      </td>
                      <td className="small text-muted">
                        {formatDate(student.created_at)}
                      </td>
                      <td>
                        <StatusBadge status={isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className={`btn btn-sm py-1 px-2 ${
                            isActive
                              ? 'btn-outline-danger'
                              : 'btn-outline-success'
                          }`}
                          onClick={() => handleToggle(student)}
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
