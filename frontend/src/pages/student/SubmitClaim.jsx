import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCalendar, FiMapPin, FiShield } from 'react-icons/fi';
import { createClaimApi, getItemByIdApi } from '../../services/api';
import { formatDate } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';

export default function SubmitClaim() {
  const { itemId } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getItemByIdApi(itemId)
      .then((res) => {
        if (active) setItem(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Item not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [itemId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (description.trim().length < 20) {
      setError(
        'Please provide at least 20 characters of supporting ownership details.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await createClaimApi({
        item_report: Number(itemId),
        claim_description: description.trim(),
      });
      navigate('/student/my-claims', {
        state: {
          banner:
            'Ownership claim submitted! It is now Pending administrator verification.',
        },
      });
    } catch (err) {
      setError(err.message || 'Unable to submit claim.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader message="Loading item summary..." />;

  if (!item) {
    return (
      <div className="slf-card slf-empty-state">
        <h5 className="fw-bold">Item unavailable</h5>
        <p className="small">{error || 'Unable to load the selected item.'}</p>
        <Link to="/student/browse" className="btn btn-slf-primary btn-sm">
          Browse Items
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        to={`/student/items/${item.id}`}
        className="small fw-medium d-inline-flex align-items-center gap-1 text-muted mb-3"
      >
        <FiArrowLeft size={14} /> Back to Item Details
      </Link>

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="slf-card">
            <div className="slf-card-header">
              <h3 className="slf-card-title d-flex align-items-center gap-2">
                <FiShield style={{ color: 'var(--slf-navy)' }} />
                Submit Ownership Claim
              </h3>
            </div>
            <div className="slf-card-body">
              {error && (
                <div className="alert alert-danger py-2 px-3 small" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label className="form-label">
                    Supporting Ownership Details *
                  </label>
                  <textarea
                    className="form-control"
                    rows={5}
                    placeholder="Describe specific details not fully visible in the public post: initials, stickers, serial/mark, contents inside, exact date/time lost, or purchase bill availability..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                  <div className="form-text">
                    Minimum 20 characters. Only you and the campus administrator
                    can view these claim details.
                  </div>
                </div>

                <div className="admin-alert-bar mb-4">
                  After submitting, your claim is marked{' '}
                  <strong>Pending</strong>. If approved, you will be notified to
                  visit the Student Welfare Cell for physical handover
                  verification.
                </div>

                <div className="d-flex justify-content-end gap-2">
                  <Link
                    to={`/student/items/${item.id}`}
                    className="btn btn-slf-outline"
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    className="btn btn-slf-primary"
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting Claim...' : 'Submit Claim'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="slf-card">
            <div className="slf-card-header">
              <h3 className="slf-card-title">Claimed Item Summary</h3>
            </div>
            <div className="slf-card-body">
              <div className="d-flex gap-2 mb-2">
                <StatusBadge status={item.report_type} showDot={false} />
                <StatusBadge status={item.status} />
              </div>
              <h6 className="fw-bold mb-2">{item.item_name}</h6>
              <p className="small text-muted mb-3">{item.description}</p>
              <div className="small text-muted d-grid gap-1">
                <div>
                  <strong>Category:</strong> {item.category_name}
                </div>
                <div>
                  <FiMapPin size={12} className="me-1" />
                  {item.location}
                </div>
                <div>
                  <FiCalendar size={12} className="me-1" />
                  {formatDate(item.report_date)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

