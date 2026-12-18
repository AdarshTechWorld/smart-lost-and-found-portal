export default function PageLoader({
  message = 'Loading...',
  fullScreen = false,
}) {
  return (
    <div
      className={`slf-loader-wrap ${fullScreen ? 'slf-loader-fullscreen' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="slf-spinner" />
      <span className="small fw-medium">{message}</span>
    </div>
  );
}

