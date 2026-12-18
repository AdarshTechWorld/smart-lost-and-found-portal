import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiCheckCircle,
  FiClipboard,
  FiClock,
  FiFolder,
  FiLayers,
  FiUsers,
} from 'react-icons/fi';
import { getAdminDashboardApi } from '../../services/api';
import { formatDate } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getAdminDashboardApi()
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

  if (loading) return <PageLoader message="Loading admin summary..." />;

  const counts = data?.counts || {};
  const pendingReports = data?.pending_reports || [];
  const pendingClaims = data?.pending_claims || [];

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>Administrator Overview</h2>
          <p>
            Review pending lost/found reports, verify ownership claims, and
            track confirmed handovers.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/items" className="btn btn-slf-outline btn-sm">
            Review Reports
          </Link>
          <Link to="/admin/claims" className="btn btn-slf-primary btn-sm">
            Review Claims
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <div className="slf-stat-card">
            <div>
              <div className="slf-stat-label">Pending Reports</div>
              <div className="slf-stat-value">{counts.pending_reports ?? 0}</div>
              <div className="slf-stat-hint">
                {counts.total_reports ?? 0} total reports
              </div>
            </div>
            <div className="slf-stat-icon stat-gold">
              <FiClock />
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="slf-stat-card">
            <div>
              <div className="slf-stat-label">Pending Claims</div>
              <div className="slf-stat-value">{counts.pending_claims ?? 0}</div>
              <div className="slf-stat-hint">
                {counts.total_claims ?? 0} total submitted
              </div>
            </div>
            <div className="slf-stat-icon stat-burgundy">
              <FiCheckCircle />
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="slf-stat-card">
            <div>
              <div className="slf-stat-label">Returned Items</div>
              <div className="slf-stat-value">{counts.returned_items ?? 0}</div>
              <div className="slf-stat-hint">
                {counts.approved_reports ?? 0} active listings
              </div>
            </div>
            <div className="slf-stat-icon stat-info">
              <FiLayers />
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="slf-stat-card">
            <div>
              <div className="slf-stat-label">Registered Students</div>
              <div className="slf-stat-value">{counts.total_students ?? 0}</div>
              <div className="slf-stat-hint">
                {counts.total_categories ?? 0} item categories
              </div>
            </div>
            <div className="slf-stat-icon stat-navy">
              <FiUsers />
            </div>
          </div>
        </div>
      </div>

      {/* Pending Queues */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-7">
          <div className="slf-card h-100">
            <div className="slf-card-header">
              <h3 className="slf-card-title d-flex align-items-center gap-2">
                <FiClipboard /> Reports Awaiting Approval
              </h3>
              <Link
                to="/admin/items"
                className="small fw-semibold d-inline-flex align-items-center gap-1"
              >
                Manage all <FiArrowRight size={14} />
              </Link>
            </div>
            {pendingReports.length === 0 ? (
              <div className="slf-empty-state py-4">
                <p className="mb-0 small">All item reports have been reviewed.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table slf-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Type</th>
                      <th>Reporter</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingReports.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="fw-semibold">{item.item_name}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {item.category_name} &middot; {item.location}
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={item.report_type} showDot={false} />
                        </td>
                        <td className="small">{item.reporter_name}</td>
                        <td className="small text-muted">
                          {formatDate(item.report_date)}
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
              <h3 className="slf-card-title d-flex align-items-center gap-2">
                <FiCheckCircle /> Pending Claims
              </h3>
              <Link
                to="/admin/claims"
                className="small fw-semibold d-inline-flex align-items-center gap-1"
              >
                Review all <FiArrowRight size={14} />
              </Link>
            </div>
            <div className="slf-card-body">
              {pendingClaims.length === 0 ? (
                <div className="text-center text-muted py-4 small">
                  No pending ownership claims right now.
                </div>
              ) : (
                <div className="d-grid gap-2">
                  {pendingClaims.map((claim) => (
                    <div key={claim.id} className="admin-review-box">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                        <div className="fw-semibold small">{claim.item_name}</div>
                        <StatusBadge status={claim.status} />
                      </div>
                      <div className="text-muted mb-1" style={{ fontSize: '0.76rem' }}>
                        Claimant: <strong>{claim.claimant_name}</strong>
                      </div>
                      <p
                        className="text-muted small mb-0"
                        style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {claim.claim_description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Admin Links */}
      <div className="row g-3">
        <div className="col-md-4">
          <Link to="/admin/categories" className="quick-action-tile">
            <span className="quick-action-icon stat-navy">
              <FiFolder />
            </span>
            <div>
              <div className="small fw-bold">Manage Categories</div>
              <div className="text-muted fw-normal" style={{ fontSize: '0.78rem' }}>
                Add, edit, or deactivate categories
              </div>
            </div>
          </Link>
        </div>
        <div className="col-md-4">
          <Link to="/admin/students" className="quick-action-tile">
            <span className="quick-action-icon stat-gold">
              <FiUsers />
            </span>
            <div>
              <div className="small fw-bold">Student Directory</div>
              <div className="text-muted fw-normal" style={{ fontSize: '0.78rem' }}>
                Manage registered student accounts
              </div>
            </div>
          </Link>
        </div>
        <div className="col-md-4">
          <Link to="/admin/returned" className="quick-action-tile">
            <span className="quick-action-icon stat-info">
              <FiLayers />
            </span>
            <div>
              <div className="small fw-bold">Returned Items Log</div>
              <div className="text-muted fw-normal" style={{ fontSize: '0.78rem' }}>
                View verified handover history
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

