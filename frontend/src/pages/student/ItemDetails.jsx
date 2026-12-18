import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  FiArrowLeft,
  FiCalendar,
  FiCheckCircle,
  FiInfo,
  FiMapPin,
  FiPackage,
  FiTag,
  FiZap,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { getItemByIdApi, getItemMatchesApi } from '../../services/api';
import {
  MATCH_THRESHOLD,
  formatDate,
  formatDateTime,
  getCategoryAccentColor,
} from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';

export default function ItemDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const fetched = await getItemByIdApi(id);
        if (!active) return;
        setItem(fetched);
        const matchList = await getItemMatchesApi(id);
        if (active) setMatches(Array.isArray(matchList) ? matchList : []);
      } catch (err) {
        if (active) setError(err.message || 'Could not load item report.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <PageLoader message="Loading item details..." />;

  if (error || !item) {
    return (
      <div className="slf-card slf-empty-state">
        <h5 className="fw-bold">Report not available</h5>
        <p className="small">{error || 'The requested item was not found.'}</p>
        <Link to="/student/browse" className="btn btn-slf-primary btn-sm">
          Back to Browse Items
        </Link>
      </div>
    );
  }

  const isOwner = Number(item.user) === Number(user?.id);
  const canClaim = !isOwner && item.status === 'APPROVED';
  const accent = getCategoryAccentColor(item.category_name);

  return (
    <div>
      <Link
        to="/student/browse"
        className="small fw-medium d-inline-flex align-items-center gap-1 text-muted mb-3"
      >
        <FiArrowLeft size={14} /> Back to Browse Items
      </Link>

      {location.state?.banner && (
        <div
          className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2 mb-3"
          role="status"
        >
          <FiCheckCircle />
          <span>{location.state.banner}</span>
        </div>
      )}

      <div className="slf-card mb-4">
        <div className="slf-card-body">
          <div className="row g-4">
            <div className="col-12 col-md-5">
              <div className="detail-media-box">
                {item.item_image ? (
                  <img src={item.item_image} alt={item.item_name} />
                ) : (
                  <div
                    className="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white p-4"
                    style={{
                      minHeight: 280,
                      background: `linear-gradient(135deg, ${accent} 0%, ${accent}cc 100%)`,
                    }}
                  >
                    <FiPackage size={44} className="mb-2 opacity-75" />
                    <div className="fw-semibold">{item.category_name}</div>
                    <small className="opacity-75">No photograph uploaded</small>
                  </div>
                )}
              </div>
            </div>

            <div className="col-12 col-md-7 d-flex flex-column">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <StatusBadge status={item.report_type} showDot={false} />
                <StatusBadge status={item.status} />
                {isOwner && (
                  <span className="slf-badge status-closed">Your Report</span>
                )}
              </div>

              <h2 className="fw-bold mb-2">{item.item_name}</h2>

              <p className="text-muted mb-3">{item.description}</p>

              <div className="row g-2 mb-3">
                <div className="col-sm-6">
                  <div className="p-2 px-3 rounded-3 border bg-light small">
                    <div className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.73rem' }}>
                      <FiTag size={12} /> Category
                    </div>
                    <div className="fw-semibold">{item.category_name}</div>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="p-2 px-3 rounded-3 border bg-light small">
                    <div className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.73rem' }}>
                      <FiMapPin size={12} /> Campus Location
                    </div>
                    <div className="fw-semibold">{item.location}</div>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="p-2 px-3 rounded-3 border bg-light small">
                    <div className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.73rem' }}>
                      <FiCalendar size={12} /> Date{' '}
                      {item.report_type === 'LOST' ? 'Lost' : 'Found'}
                    </div>
                    <div className="fw-semibold">{formatDate(item.report_date)}</div>
                  </div>
                </div>
                <div className="col-sm-6">
                  <div className="p-2 px-3 rounded-3 border bg-light small">
                    <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                      Submitted On
                    </div>
                    <div className="fw-semibold">{formatDateTime(item.created_at)}</div>
                  </div>
                </div>
              </div>

              {item.admin_note && (
                <div className="alert alert-warning py-2 px-3 small mb-3">
                  <strong>Administrator Note:</strong> {item.admin_note}
                </div>
              )}

              {item.status === 'RETURNED' && (
                <div className="admin-handover-badge mb-3">
                  <strong>Handover Recorded:</strong> Returned to{' '}
                  {item.handover_to || 'verified owner'} on{' '}
                  {formatDate(item.handover_date)}
                  {item.handover_notes ? ` — ${item.handover_notes}` : ''}
                </div>
              )}

              <div className="mt-auto pt-2 d-flex flex-wrap align-items-center justify-content-between gap-2 border-top">
                <div className="small text-muted d-flex align-items-center gap-1">
                  <FiInfo size={14} />
                  Reporter contact details are kept private for campus security.
                </div>
                {canClaim && (
                  <Link
                    to={`/student/claim/${item.id}`}
                    className="btn btn-slf-primary"
                  >
                    Submit Ownership Claim
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rule-Based Possible Matches */}
      <section className="slf-card">
        <div className="slf-card-header flex-wrap">
          <div>
            <h3 className="slf-card-title d-flex align-items-center gap-2">
              <FiZap style={{ color: 'var(--slf-gold)' }} />
              Possible Matches (Rule-Based Score &ge; {MATCH_THRESHOLD}/100)
            </h3>
            <small className="text-muted">
              Weights: Category (30) &middot; Item Name (30) &middot; Description
              (20) &middot; Location (10) &middot; Date (10)
            </small>
          </div>
          <span className="match-score-pill">
            {matches.length} {matches.length === 1 ? 'Candidate' : 'Candidates'}
          </span>
        </div>

        <div className="slf-card-body">
          <div className="admin-alert-bar mb-3">
            <strong>Important:</strong> A score of {MATCH_THRESHOLD} or more
            indicates only that two reports may be related. It is{' '}
            <strong>not proof of ownership</strong>. Claims and handover always
            require administrator verification.
          </div>

          {matches.length === 0 ? (
            <p className="text-muted small mb-0 text-center py-3">
              No opposite-type approved reports currently score {MATCH_THRESHOLD}{' '}
              or higher against this item.
            </p>
          ) : (
            <div className="d-grid gap-3">
              {matches.map((match) => (
                <div key={match.id} className="p-3 border rounded-3 bg-white">
                  <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
                    <div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <StatusBadge status={match.report_type} showDot={false} />
                        <span className="small text-muted fw-medium">
                          {match.category_name}
                        </span>
                      </div>
                      <h6 className="fw-bold mb-1">
                        <Link to={`/student/items/${match.id}`}>
                          {match.item_name}
                        </Link>
                      </h6>
                      <p className="small text-muted mb-1">
                        {match.description}
                      </p>
                      <div className="small text-muted">
                        <FiMapPin size={12} className="me-1" />
                        {match.location} &middot;{' '}
                        <FiCalendar size={12} className="mx-1" />
                        {formatDate(match.report_date)}
                      </div>
                    </div>

                    <div className="text-end">
                      <span className="match-score-pill d-inline-block mb-2">
                        {match.match_score}/100 Score
                      </span>
                      <div>
                        <Link
                          to={`/student/items/${match.id}`}
                          className="btn btn-slf-outline btn-sm"
                        >
                          Inspect Match
                        </Link>
                      </div>
                    </div>
                  </div>

                  {match.match_breakdown && (
                    <div className="match-breakdown-grid">
                      <div className="match-factor-chip">
                        <small>Category</small>
                        <strong>{match.match_breakdown.category}/30</strong>
                      </div>
                      <div className="match-factor-chip">
                        <small>Item Name</small>
                        <strong>{match.match_breakdown.item_name}/30</strong>
                      </div>
                      <div className="match-factor-chip">
                        <small>Description</small>
                        <strong>{match.match_breakdown.description}/20</strong>
                      </div>
                      <div className="match-factor-chip">
                        <small>Location</small>
                        <strong>{match.match_breakdown.location}/10</strong>
                      </div>
                      <div className="match-factor-chip">
                        <small>Date</small>
                        <strong>{match.match_breakdown.date}/10</strong>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

