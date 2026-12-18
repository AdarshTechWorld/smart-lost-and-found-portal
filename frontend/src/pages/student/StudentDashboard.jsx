import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAlertCircle,
  FiArrowRight,
  FiCheckSquare,
  FiCompass,
  FiFileText,
  FiPlusCircle,
  FiZap,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { getStudentDashboardApi } from '../../services/api';
import { formatDate } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getStudentDashboardApi()
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader message="Loading your dashboard..." />;

  const counts = data?.counts || {};
  const recentReports = data?.recent_reports || [];
  const recentClaims = data?.recent_claims || [];

  return (
    <div>
      {/* Welcome Banner */}
      <section className="student-hero">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 position-relative" style={{ zIndex: 1 }}>
          <div>
            <h2>Hello, {user?.first_name || user?.username}</h2>
            <p>
              Report a misplaced or found item, browse approved campus listings,
              and track your claims from a single dashboard.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link
              to="/student/report-lost"
              className="btn btn-sm fw-semibold"
              style={{
                background: 'var(--slf-burgundy)',
                color: '#fff',
                borderRadius: 8,
                padding: '0.55rem 1rem',
              }}
            >
              + Report Lost
            </Link>
            <Link
              to="/student/report-found"
              className="btn btn-sm fw-semibold"
              style={{
                background: '#ffffff',
                color: 'var(--slf-navy)',
                borderRadius: 8,
                padding: '0.55rem 1rem',
              }}
            >
              + Report Found
            </Link>
          </div>
        </div>
      </section>

      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <div className="slf-stat-card">
            <div>
              <div className="slf-stat-label">My Reports</div>
              <div className="slf-stat-value">{counts.my_reports ?? 0}</div>
              <div className="slf-stat-hint">
                {counts.lost_reports ?? 0} Lost &middot; {counts.found_reports ?? 0} Found
              </div>
            </div>
            <div className="slf-stat-icon stat-navy">
              <FiFileText />
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="slf-stat-card">
            <div>
              <div className="slf-stat-label">Pending Review</div>
              <div className="slf-stat-value">{counts.pending_reports ?? 0}</div>
              <div className="slf-stat-hint">Awaiting admin approval</div>
            </div>
            <div className="slf-stat-icon stat-gold">
              <FiAlertCircle />
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="slf-stat-card">
            <div>
              <div className="slf-stat-label">Possible Matches</div>
              <div className="slf-stat-value">{counts.possible_matches ?? 0}</div>
              <div className="slf-stat-hint">Rule-based score 60+</div>
            </div>
            <div className="slf-stat-icon stat-burgundy">
              <FiZap />
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="slf-stat-card">
            <div>
              <div className="slf-stat-label">My Claims</div>
              <div className="slf-stat-value">{counts.my_claims ?? 0}</div>
              <div className="slf-stat-hint">
                {counts.approved_claims ?? 0} approved for handover
              </div>
            </div>
            <div className="slf-stat-icon stat-success">
              <FiCheckSquare />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <Link to="/student/browse" className="quick-action-tile">
            <span className="quick-action-icon stat-navy">
              <FiCompass />
            </span>
            <div>
              <div className="small fw-bold">Browse Approved Items</div>
              <div className="text-muted fw-normal" style={{ fontSize: '0.78rem' }}>
                Search by keyword, category, or date
              </div>
            </div>
          </Link>
        </div>
        <div className="col-12 col-md-4">
          <Link to="/student/report-lost" className="quick-action-tile">
            <span className="quick-action-icon stat-burgundy">
              <FiAlertCircle />
            </span>
            <div>
              <div className="small fw-bold">Report a Lost Item</div>
              <div className="text-muted fw-normal" style={{ fontSize: '0.78rem' }}>
                Submit details and optional photo
              </div>
            </div>
          </Link>
        </div>
        <div className="col-12 col-md-4">
          <Link to="/student/report-found" className="quick-action-tile">
            <span className="quick-action-icon stat-info">
              <FiPlusCircle />
            </span>
            <div>
              <div className="small fw-bold">Report a Found Item</div>
              <div className="text-muted fw-normal" style={{ fontSize: '0.78rem' }}>
                Help return a classmate&rsquo;s belonging
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Reports & Claims */}
      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="slf-card h-100">
            <div className="slf-card-header">
              <h3 className="slf-card-title">Recent Reports</h3>
              <Link
                to="/student/my-reports"
                className="small fw-semibold d-inline-flex align-items-center gap-1"
              >
                View all <FiArrowRight size={14} />
              </Link>
            </div>
            {recentReports.length === 0 ? (
              <div className="slf-empty-state py-4">
                <p className="mb-2">You haven&rsquo;t submitted any reports yet.</p>
                <Link to="/student/report-lost" className="btn btn-slf-primary btn-sm">
                  Create Your First Report
                </Link>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table slf-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Type</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentReports.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <Link
                            to={`/student/items/${item.id}`}
                            className="fw-semibold text-dark"
                          >
                            {item.item_name}
                          </Link>
                          <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                            {item.category_name} &middot; {item.location}
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={item.report_type} showDot={false} />
                        </td>
                        <td className="text-muted small">
                          {formatDate(item.report_date)}
                        </td>
                        <td>
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="slf-card h-100">
            <div className="slf-card-header">
              <h3 className="slf-card-title">Recent Claims</h3>
              <Link
                to="/student/my-claims"
                className="small fw-semibold d-inline-flex align-items-center gap-1"
              >
                View all <FiArrowRight size={14} />
              </Link>
            </div>
            <div className="slf-card-body">
              {recentClaims.length === 0 ? (
                <div className="text-center text-muted py-4 small">
                  No claims submitted yet. Browse approved items to submit a
                  claim when you find your belonging.
                </div>
              ) : (
                <div className="d-grid gap-2">
                  {recentClaims.map((claim) => (
                    <div
                      key={claim.id}
                      className="p-3 rounded-3 border bg-light"
                    >
                      <div className="d-flex align-items-start justify-content-between gap-2 mb-1">
                        <Link
                          to={`/student/items/${claim.item_report}`}
                          className="fw-semibold small text-dark"
                        >
                          {claim.item_name}
                        </Link>
                        <StatusBadge status={claim.status} />
                      </div>
                      <p
                        className="text-muted mb-1"
                        style={{
                          fontSize: '0.8rem',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {claim.claim_description}
                      </p>
                      <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                        Submitted {formatDate(claim.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

