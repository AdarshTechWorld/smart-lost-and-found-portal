import { FiAlertTriangle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';

export default function ConfirmModal({
  isOpen,
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  if (!isOpen) return null;

  const iconMap = {
    danger: { icon: <FiAlertTriangle />, color: '#b91c1c', bg: '#fef2f2' },
    success: { icon: <FiCheckCircle />, color: '#15803d', bg: '#ecfdf3' },
    info: { icon: <FiInfo />, color: '#142a40', bg: '#e8eef5' },
  };
  const iconStyle = iconMap[variant] || iconMap.info;

  const btnClass =
    variant === 'danger'
      ? 'btn btn-danger'
      : variant === 'success'
        ? 'btn btn-success'
        : 'btn btn-slf-primary';

  return (
    <div
      className="slf-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel?.();
      }}
    >
      <div className="slf-modal-dialog">
        <div className="d-flex align-items-start justify-content-between p-3 pb-2 border-bottom">
          <div className="d-flex align-items-center gap-2">
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: iconStyle.bg,
                color: iconStyle.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.05rem',
              }}
            >
              {iconStyle.icon}
            </div>
            <h5 className="mb-0 fw-bold fs-6">{title}</h5>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-link text-muted p-1"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close modal"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="p-3">
          {message && <p className="text-muted mb-2 small">{message}</p>}
          {children}
        </div>

        <div className="d-flex justify-content-end gap-2 px-3 py-2 bg-light border-top">
          <button
            type="button"
            className="btn btn-slf-outline btn-sm"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`${btnClass} btn-sm`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

