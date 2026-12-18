import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiEye, FiFileText, FiTrash2 } from 'react-icons/fi';
import { deleteItemApi, getMyItemsApi } from '../../services/api';
import { formatDate } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';

export default function MyReports() {
  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getMyItemsApi()
      .then((res) => {
        if (active) setItems(Array.isArray(res) ? res : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteItemApi(deleteTarget.id);
      setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtered =
    statusFilter === 'ALL'
      ? items
      : items.filter((i) => i.status === statusFilter);

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>My Submitted Reports</h2>
          <p>
            Track administrator approvals, rejections, possible matches, and
            returned statuses.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/student/report-lost" className="btn btn-slf-accent btn-sm">
            + Report Lost
          </Link>
          <Link to="/student/report-found" className="btn btn-slf-primary btn-sm">
            + Report Found
          </Link>
        </div>
      </div>

      <div className="admin-filter-tabs mb-3">
        {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'RETURNED'].map((st) => (
          <button
            key={st}
            type="button"
            className={`admin-filter-tab ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st === 'ALL' ? `All (${items.length})` : st.charAt(0) + st.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader message="Loading your reports..." />
      ) : filtered.length === 0 ? (
        <div className="slf-card slf-empty-state">
          <div className="slf-empty-icon">
            <FiFileText />
          </div>
          <h5 className="fw-bold">No reports in this view</h5>
          <p className="small mb-3">
            Submit a lost or found report to start tracking it here.
          </p>
          <Link to="/student/report-lost" className="btn btn-slf-primary btn-sm">
            Submit a Report
          </Link>
        </div>
      ) : (
        <div className="slf-card">
          <div className="table-responsive">
            <table className="table slf-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link
                        to={`/student/items/${item.id}`}
                        className="fw-semibold text-dark"
                      >
                        {item.item_name}
                      </Link>
                      {item.admin_note && (
                        <div className="text-danger mt-1" style={{ fontSize: '0.75rem' }}>
                          Admin note: {item.admin_note}
                        </div>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={item.report_type} showDot={false} />
                    </td>
                    <td className="small text-muted">{item.category_name}</td>
                    <td className="small">{item.location}</td>
                    <td className="small text-muted">{formatDate(item.report_date)}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1">
                        <Link
                          to={`/student/items/${item.id}`}
                          className="btn btn-sm btn-slf-outline px-2 py-1"
                          title="View Details & Matches"
                        >
                          <FiEye size={14} />
                        </Link>
                        {item.status !== 'RETURNED' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger px-2 py-1"
                            title="Delete report"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <FiTrash2 size={14} />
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

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Report"
        message={`Are you sure you want to delete "${deleteTarget?.item_name}"? This action cannot be undone.`}
        confirmText="Delete Report"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
