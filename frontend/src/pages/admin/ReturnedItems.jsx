import { useEffect, useState } from 'react';
import { FiCheckCircle, FiLayers, FiSearch } from 'react-icons/fi';
import { getItemsApi } from '../../services/api';
import { formatDate } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';

export default function ReturnedItems() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getItemsApi({ status: 'RETURNED' })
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

  const filtered = items.filter((i) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      i.item_name.toLowerCase().includes(q) ||
      (i.handover_to || '').toLowerCase().includes(q) ||
      i.location.toLowerCase().includes(q) ||
      i.category_name.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>Returned Items Log</h2>
          <p>
            Permanent campus record of verified physical handovers and resolved
            lost/found reports.
          </p>
        </div>
        <span className="slf-badge status-returned py-2 px-3">
          <FiCheckCircle /> {items.length} Returned
        </span>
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
            placeholder="Search by item, recipient, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <PageLoader message="Loading returned items log..." />
      ) : filtered.length === 0 ? (
        <div className="slf-card slf-empty-state">
          <div className="slf-empty-icon">
            <FiLayers />
          </div>
          <h5 className="fw-bold">No returned items yet</h5>
          <p className="small mb-0">
            Items marked as Returned after verified handover will be logged
            here.
          </p>
        </div>
      ) : (
        <div className="slf-card">
          <div className="table-responsive">
            <table className="table slf-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Returned To</th>
                  <th>Handover Date</th>
                  <th>Verification Notes</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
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
                    <td className="small fw-semibold">
                      {item.handover_to || 'Verified Owner'}
                    </td>
                    <td className="small text-muted">
                      {formatDate(item.handover_date || item.updated_at)}
                    </td>
                    <td className="small text-muted" style={{ maxWidth: 280 }}>
                      {item.handover_notes || 'Verified at Student Welfare Cell.'}
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

