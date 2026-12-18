import { INSTITUTION_NAME, APP_NAME } from '../utils/constants';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="slf-footer">
      <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2">
        <span>
          <strong>{APP_NAME}</strong> &middot; {INSTITUTION_NAME}
        </span>
        <span className="text-muted">
          &copy; {year} Campus Lost &amp; Found Management System
        </span>
      </div>
    </footer>
  );
}

