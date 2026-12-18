import { Outlet } from 'react-router-dom';
import { FiCheckCircle, FiSearch, FiShield } from 'react-icons/fi';
import { HiOutlineSearchCircle } from 'react-icons/hi';
import { APP_NAME, INSTITUTION_NAME } from '../utils/constants';

export default function AuthLayout() {
  return (
    <div className="auth-shell">
      <section className="auth-brand-panel">
        <div className="auth-brand-top">
          <div className="auth-brand-mark">
            <HiOutlineSearchCircle />
          </div>
          <div className="auth-brand-institution">{INSTITUTION_NAME}</div>
          <h1 className="auth-brand-title">{APP_NAME}</h1>
          <div className="slf-gold-rule mb-3" />
          <p className="auth-brand-subtitle">
            A centralized campus platform to report lost and found belongings,
            discover rule-based matches, submit ownership claims, and track
            verified returns.
          </p>
        </div>

        <div className="auth-features">
          <div className="auth-feature-item">
            <div className="auth-feature-icon">
              <FiSearch />
            </div>
            <div>
              <h6>Centralized Search &amp; Smart Matching</h6>
              <p>
                Search approved reports by category, location, and date with
                transparent weighted match suggestions (60+ threshold).
              </p>
            </div>
          </div>

          <div className="auth-feature-item">
            <div className="auth-feature-icon">
              <FiCheckCircle />
            </div>
            <div>
              <h6>Verified Claim &amp; Handover Workflow</h6>
              <p>
                Submit ownership claims with supporting details. Administrators
                review reports and record physical handovers.
              </p>
            </div>
          </div>

          <div className="auth-feature-item">
            <div className="auth-feature-icon">
              <FiShield />
            </div>
            <div>
              <h6>Privacy-First Campus Access</h6>
              <p>
                Role-based student and administrator dashboards protect private
                contact details while keeping status transparent.
              </p>
            </div>
          </div>
        </div>

        <div className="auth-brand-footer">
          MCA Mini Project &middot; Institute of Management &amp; Research,
          Ghaziabad
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="w-100 d-flex flex-column align-items-center">
          <div className="auth-mobile-brand">
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-3 mb-2"
              style={{
                width: 44,
                height: 44,
                background: 'var(--slf-navy)',
                color: '#f1d9a7',
                fontSize: '1.35rem',
              }}
            >
              <HiOutlineSearchCircle />
            </div>
            <h4 className="fw-bold mb-0">{APP_NAME}</h4>
            <small className="text-muted">{INSTITUTION_NAME}</small>
          </div>
          <Outlet />
        </div>
      </section>
    </div>
  );
}

