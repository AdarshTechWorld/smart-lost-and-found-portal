import { NavLink } from 'react-router-dom';
import { FiLogOut, FiShield, FiX } from 'react-icons/fi';
import { HiOutlineSearchCircle } from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';
import { INSTITUTION_SHORT } from '../utils/constants';

export default function Sidebar({
  sections = [],
  isOpen = false,
  onClose,
  isAdminMode = false,
}) {
  const { logout } = useAuth();

  return (
    <>
      <div
        className={`slf-sidebar-overlay ${isOpen ? 'show' : ''}`}
        onClick={onClose}
      />

      <aside
        className={`slf-sidebar ${isAdminMode ? 'slf-sidebar-admin' : ''} ${
          isOpen ? 'open' : ''
        }`}
      >
        <div className="slf-sidebar-brand justify-content-between">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <div className="slf-sidebar-logo">
              {isAdminMode ? <FiShield /> : <HiOutlineSearchCircle />}
            </div>
            <div className="min-w-0">
              <div className="slf-sidebar-brand-title text-truncate">
                Lost &amp; Found
              </div>
              <div className="slf-sidebar-brand-sub text-truncate">
                {isAdminMode ? 'Admin Console' : INSTITUTION_SHORT}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-sm text-white-50 d-lg-none p-1"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <FiX size={19} />
          </button>
        </div>

        <nav className="slf-sidebar-nav">
          {sections.map((section) => (
            <div key={section.label}>
              <div className="slf-sidebar-section-label">{section.label}</div>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `slf-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="slf-nav-link-inner">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="slf-nav-badge">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="slf-sidebar-footer">
          <button
            type="button"
            onClick={logout}
            className="btn btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
            style={{
              background: 'rgba(255,255,255,0.08)',
              color: '#f1f5f9',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: '8px',
              padding: '0.52rem 0.75rem',
            }}
          >
            <FiLogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

