import { Link } from 'react-router-dom';
import { FiBell, FiLogOut, FiMenu, FiUser } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/constants';

export default function Navbar({
  title = 'Dashboard',
  subtitle = '',
  unreadCount = 0,
  onToggleSidebar,
  notificationsPath = '/student/notifications',
  profilePath = '/student/profile',
}) {
  const { user, isAdmin, logout } = useAuth();

  return (
    <header className="slf-navbar">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="slf-icon-btn d-lg-none"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <FiMenu size={19} />
        </button>
        <div className="min-w-0">
          <h1 className="slf-navbar-title text-truncate">{title}</h1>
          {subtitle && (
            <div className="slf-navbar-subtitle text-truncate d-none d-sm-block">
              {subtitle}
            </div>
          )}
        </div>
      </div>

      <div className="d-flex align-items-center gap-2">
        {isAdmin && (
          <span className="admin-role-pill d-none d-md-inline-flex">
            Administrator
          </span>
        )}

        {!isAdmin && (
          <Link
            to={notificationsPath}
            className="slf-icon-btn"
            aria-label="Notifications"
            title="Notifications"
          >
            <FiBell size={18} />
            {unreadCount > 0 && (
              <span className="slf-notif-dot">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
        )}

        <div className="dropdown">
          <button
            type="button"
            className="btn p-0 border-0 bg-transparent d-flex align-items-center gap-2"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          >
            <span
              className={`slf-avatar ${isAdmin ? 'slf-avatar-admin' : ''}`}
            >
              {getInitials(user)}
            </span>
            <div className="text-start d-none d-md-block lh-sm">
              <div className="fw-semibold small text-dark">
                {user?.full_name || user?.username || 'User'}
              </div>
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                {isAdmin ? 'Admin Account' : user?.department || 'Student'}
              </div>
            </div>
          </button>

          <ul className="dropdown-menu dropdown-menu-end shadow-sm border mt-2">
            <li className="px-3 py-2 border-bottom d-md-none">
              <div className="fw-semibold small">
                {user?.full_name || user?.username}
              </div>
              <div className="text-muted small">{user?.email}</div>
            </li>
            <li>
              <Link
                to={profilePath}
                className="dropdown-item d-flex align-items-center gap-2 py-2 small"
              >
                <FiUser size={15} />
                My Profile
              </Link>
            </li>
            <li>
              <hr className="dropdown-divider my-1" />
            </li>
            <li>
              <button
                type="button"
                className="dropdown-item d-flex align-items-center gap-2 py-2 small text-danger"
                onClick={logout}
              >
                <FiLogOut size={15} />
                Sign Out
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}

