import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  FiCheck,
  FiClipboard,
  FiPackage,
  FiRotateCw,
  FiX,
} from 'react-icons/fi';
import {
  adminReviewItemApi,
  getCategoriesApi,
  getItemsApi,
  markItemReturnedApi,
} from '../../services/api';
import { formatDate } from '../../utils/constants';
import SearchBar from '../../components/SearchBar';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';

const INITIAL_FILTERS = {
  search: '',
  report_type: 'ALL',
  category: 'ALL',
  status: 'ALL',
  date_from: '',
};

export default function ManageItems() {
  const outletCtx = useOutletContext() || {};
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [reviewModal, setReviewModal] = useState(null); // { item, action: 'APPROVED' | 'REJECTED' }
  const [adminNote, setAdminNote] = useState('');

  const [handoverModal, setHandoverModal] = useState(null); // item
  const [handoverForm, setHandoverForm] = useState({
    handover_to: '',
    handover_date: new Date().toISOString().slice(0, 10),
    handover_notes: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCategoriesApi()
      .then((res) => setCategories(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, []);

  const fetchItems = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const res = await getItemsApi(activeFilters);
      setItems(Array.isArray(res) ? res : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchItems(filters), 180);
    return () => clearTimeout(t);
  }, [filters, fetchItems]);

  const openReview = (item, action) => {
    setReviewModal({ item, action });
    setAdminNote(item.admin_note || '');
  };

  const confirmReview = async () => {
    if (!reviewModal) return;
    setBusy(true);
    try {
      await adminReviewItemApi(reviewModal.item.id, {
        status: reviewModal.action,
        admin_note: adminNote.trim(),
      });
      setReviewModal(null);
      setAdminNote('');
      await fetchItems(filters);
      outletCtx.refreshCounts?.();
    } finally {
      setBusy(false);
    }
  };

  const openHandover = (item) => {
    setHandoverModal(item);
    setHandoverForm({
      handover_to: '',
      handover_date: new Date().toISOString().slice(0, 10),
      handover_notes: '',
    });
  };

  const confirmHandover = async () => {
    if (!handoverModal || !handoverForm.handover_to.trim()) return;
    setBusy(true);
    try {
      await markItemReturnedApi(handoverModal.id, handoverForm);
      setHandoverModal(null);
      await fetchItems(filters);
      outletCtx.refreshCounts?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>Manage Item Reports</h2>
          <p>
            Approve legitimate reports to make them searchable, reject invalid
            entries, or record physical handovers.
          </p>
        </div>
      </div>

      <SearchBar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
        categories={categories}
        showStatusFilter
      />

      {loading ? (
        <PageLoader message="Loading item reports..." />
      ) : items.length === 0 ? (
        <div className="slf-card slf-empty-state">
          <div className="slf-empty-icon">
            <FiClipboard />
          </div>
          <h5 className="fw-bold">No reports match your filters</h5>
          <p className="small mb-0">Try resetting the search filters above.</p>
        </div>
      ) : (
        <div className="slf-card">
          <div className="table-responsive">
            <table className="table slf-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Reporter</th>
                  <th>Location &amp; Date</th>
                  <th>Status</th>
                  <th className="text-end">Admin Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td style={{ minWidth: 230 }}>
                      <div className="d-flex align-items-center gap-2">
                        {item.item_image ? (
                          <img
                            src={item.item_image}
                            alt={item.item_name}
                            className="admin-thumb"
                          />
                        ) : (
                          <span className="admin-thumb">
                            <FiPackage />
                          </span>
                        )}
                        <div>
                          <div className="fw-semibold">{item.item_name}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {item.category_name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={item.report_type} showDot={false} />
                    </td>
                    <td className="small">
                      <div className="fw-medium">{item.reporter_name}</div>
                      <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                        {item.reporter_email}
                      </div>
                    </td>
                    <td className="small">
                      <div>{item.location}</div>
                      <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                        {formatDate(item.report_date)}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex flex-wrap gap-1 justify-content-end">
                        {item.status !== 'APPROVED' &&
                          item.status !== 'RETURNED' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-success py-1 px-2"
                              title="Approve report"
                              onClick={() => openReview(item, 'APPROVED')}
                            >
                              <FiCheck size={14} /> Approve
                            </button>
                          )}
                        {item.status !== 'REJECTED' &&
                          item.status !== 'RETURNED' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger py-1 px-2"
                              title="Reject report"
                              onClick={() => openReview(item, 'REJECTED')}
                            >
                              <FiX size={14} /> Reject
                            </button>
                          )}
                        {item.status === 'APPROVED' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-slf-primary py-1 px-2"
                            title="Mark Returned"
                            onClick={() => openHandover(item)}
                          >
                            <FiRotateCw size={13} /> Returned
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Approve / Reject Modal */}
      <ConfirmModal
        isOpen={Boolean(reviewModal)}
        title={
          reviewModal?.action === 'APPROVED'
            ? 'Approve Item Report'
            : 'Reject Item Report'
        }
        message={
          reviewModal?.action === 'APPROVED'
            ? `Approve "${reviewModal?.item.item_name}" so students can search and claim it.`
            : `Reject "${reviewModal?.item.item_name}". Add an optional reason for the reporter.`
        }
        confirmText={
          reviewModal?.action === 'APPROVED' ? 'Approve Report' : 'Reject Report'
        }
        variant={reviewModal?.action === 'APPROVED' ? 'success' : 'danger'}
        loading={busy}
        onConfirm={confirmReview}
        onCancel={() => setReviewModal(null)}
      >
        <label className="form-label mt-1">Administrator Note (Optional)</label>
        <textarea
          className="form-control form-control-sm"
          rows={3}
          placeholder="Add remarks visible to the reporting student..."
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
        />
      </ConfirmModal>

      {/* Handover / Mark Returned Modal */}
      <ConfirmModal
        isOpen={Boolean(handoverModal)}
        title="Confirm Physical Handover"
        message={`Record handover details to mark "${handoverModal?.item_name}" as Returned.`}
        confirmText="Mark as Returned"
        variant="info"
        loading={busy}
        onConfirm={confirmHandover}
        onCancel={() => setHandoverModal(null)}
      >
        <div className="d-grid gap-2 mt-2">
          <div>
            <label className="form-label small mb-1">Handed Over To *</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Verified owner full name"
              value={handoverForm.handover_to}
              onChange={(e) =>
                setHandoverForm({ ...handoverForm, handover_to: e.target.value })
              }
              required
            />
          </div>
          <div>
            <label className="form-label small mb-1">Handover Date *</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={handoverForm.handover_date}
              onChange={(e) =>
                setHandoverForm({
                  ...handoverForm,
                  handover_date: e.target.value,
                })
              }
            />
          </div>
          <div>
            <label className="form-label small mb-1">Verification Notes</label>
            <textarea
              className="form-control form-control-sm"
              rows={2}
              placeholder="e.g. Verified student ID card & purchase receipt"
              value={handoverForm.handover_notes}
              onChange={(e) =>
                setHandoverForm({
                  ...handoverForm,
                  handover_notes: e.target.value,
                })
              }
            />
          </div>
        </div>
      </ConfirmModal>
    </div>
  );
}

