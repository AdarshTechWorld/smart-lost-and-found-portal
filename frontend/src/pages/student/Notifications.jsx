import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FiBell, FiCheck, FiCheckCircle } from 'react-icons/fi';
import {
  getNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from '../../services/api';
import { formatDateTime } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';

export default function Notifications() {
  const outletCtx = useOutletContext() || {};
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getNotificationsApi()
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

  const handleMarkRead = async (id) => {
    await markNotificationReadApi(id);
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    outletCtx.refreshUnread?.();
  };

  const handleMarkAll = async () => {
    await markAllNotificationsReadApi();
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    outletCtx.refreshUnread?.();
  };

  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>Notifications</h2>
          <p>
            Stay updated on report approvals, possible matches, and claim
            decisions.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            className="btn btn-slf-outline btn-sm d-inline-flex align-items-center gap-1"
            onClick={handleMarkAll}
          >
            <FiCheckCircle size={14} /> Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {loading ? (
        <PageLoader message="Loading notifications..." />
      ) : items.length === 0 ? (
        <div className="slf-card slf-empty-state">
          <div className="slf-empty-icon">
            <FiBell />
          </div>
          <h5 className="fw-bold">No notifications yet</h5>
          <p className="small mb-0">
            Updates about your reports and claims will appear here.
          </p>
        </div>
      ) : (
        <div className="slf-card overflow-hidden">
          {items.map((notif) => (
            <div
              key={notif.id}
              className={`notif-item ${!notif.is_read ? 'unread' : ''}`}
            >
              <div className="notif-icon-circle">
                <FiBell size={16} />
              </div>
              <div className="flex-grow-1 min-w-0">
                <p
                  className={`mb-1 small ${!notif.is_read ? 'fw-semibold text-dark' : 'text-muted'}`}
                >
                  {notif.message}
                </p>
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {formatDateTime(notif.created_at)}
                </div>
              </div>
              {!notif.is_read && (
                <button
                  type="button"
                  className="btn btn-sm btn-slf-outline py-1 px-2 flex-shrink-0"
                  onClick={() => handleMarkRead(notif.id)}
                  title="Mark as read"
                >
                  <FiCheck size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
