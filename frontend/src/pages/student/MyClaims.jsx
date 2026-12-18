import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiCheckCircle, FiCheckSquare } from 'react-icons/fi';
import { getMyClaimsApi } from '../../services/api';
import { formatDate } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';

export default function MyClaims() {
  const location = useLocation();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getMyClaimsApi()
      .then((res) => {
        if (active) setClaims(Array.isArray(res) ? res : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>My Ownership Claims</h2>
          <p>
            Track administrator decisions and handover instructions for your
            claims.
          </p>
        </div>
        <Link to="/student/browse" className="btn btn-slf-primary btn-sm">
          Browse Approved Items
        </Link>
      </div>

      {location.state?.banner && (
        <div
          className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2 mb-3"
          role="status"
        >
          <FiCheckCircle />
          <span>{location.state.banner}</span>
        </div>
      )}

      {loading ? (
        <PageLoader message="Loading your claims..." />
      ) : claims.length === 0 ? (
        <div className="slf-card slf-empty-state">
          <div className="slf-empty-icon">
            <FiCheckSquare />
          </div>
          <h5 className="fw-bold">No claims submitted yet</h5>
          <p className="small mb-3">
            When you spot your lost item in the approved list, click &ldquo;Submit
            Ownership Claim&rdquo; on its detail page.
          </p>
          <Link to="/student/browse" className="btn btn-slf-primary btn-sm">
            Explore Campus Items
          </Link>
        </div>
      ) : (
        <div className="d-grid gap-3">
          {claims.map((claim) => (
            <div key={claim.id} className="slf-card">
              <div className="slf-card-body">
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-2">
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <StatusBadge status={claim.report_type} showDot={false} />
                      <span className="small text-muted">
                        {claim.item_category_name} &middot; {claim.item_location}
                      </span>
                    </div>
                    <h5 className="fw-bold mb-0 fs-6">
                      <Link to={`/student/items/${claim.item_report}`}>
                        {claim.item_name}
                      </Link>
                    </h5>
                  </div>
                  <StatusBadge status={claim.status} />
                </div>

                <div className="p-3 rounded-3 bg-light border small mb-2">
                  <div className="text-muted fw-semibold mb-1" style={{ fontSize: '0.74rem' }}>
                    YOUR SUPPORTING DETAILS
                  </div>
                  {claim.claim_description}
                </div>

                {claim.status === 'APPROVED' && (
                  <div className="admin-handover-badge mb-2">
                    <strong>Approved for Handover:</strong> Please visit the
                    Student Welfare Cell with your college ID card to collect
                    this item.
                  </div>
                )}

                {claim.admin_note && (
                  <div className="small text-muted mb-2">
                    <strong>Admin Note:</strong> {claim.admin_note}
                  </div>
                )}

                <div className="d-flex flex-wrap justify-content-between align-items-center small text-muted pt-2 border-top">
                  <span>Submitted {formatDate(claim.created_at)}</span>
                  <Link
                    to={`/student/items/${claim.item_report}`}
                    className="fw-semibold"
                  >
                    View Item Report &rarr;
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

