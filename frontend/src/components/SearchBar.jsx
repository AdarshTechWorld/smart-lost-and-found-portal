import { FiRotateCcw, FiSearch } from 'react-icons/fi';

export default function SearchBar({
  filters,
  onChange,
  onReset,
  categories = [],
  showStatusFilter = false,
  placeholder = 'Search by item name, description, or campus location...',
}) {
  const handleField = (field, value) => {
    onChange?.({ ...filters, [field]: value });
  };

  return (
    <div className="search-bar-card">
      <div className="row g-2 align-items-end">
        <div className="col-12 col-lg-4">
          <label className="form-label mb-1">Search Keyword</label>
          <div className="position-relative">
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
              placeholder={placeholder}
              value={filters.search || ''}
              onChange={(e) => handleField('search', e.target.value)}
            />
          </div>
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label className="form-label mb-1">Type</label>
          <select
            className="form-select"
            value={filters.report_type || 'ALL'}
            onChange={(e) => handleField('report_type', e.target.value)}
          >
            <option value="ALL">All Types</option>
            <option value="LOST">Lost Items</option>
            <option value="FOUND">Found Items</option>
          </select>
        </div>

        <div className="col-6 col-md-4 col-lg-2">
          <label className="form-label mb-1">Category</label>
          <select
            className="form-select"
            value={filters.category || 'ALL'}
            onChange={(e) => handleField('category', e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.category_name}
              </option>
            ))}
          </select>
        </div>

        {showStatusFilter ? (
          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label mb-1">Status</label>
            <select
              className="form-select"
              value={filters.status || 'ALL'}
              onChange={(e) => handleField('status', e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="RETURNED">Returned</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
        ) : (
          <div className="col-6 col-md-4 col-lg-2">
            <label className="form-label mb-1">Location</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Library"
              value={filters.location || ''}
              onChange={(e) => handleField('location', e.target.value)}
            />
          </div>
        )}

        <div className="col-6 col-md-4 col-lg-2 d-flex gap-2">
          <div className="flex-grow-1">
            <label className="form-label mb-1">Date From</label>
            <input
              type="date"
              className="form-control"
              value={filters.date_from || ''}
              onChange={(e) => handleField('date_from', e.target.value)}
            />
          </div>
          {onReset && (
            <button
              type="button"
              className="btn btn-slf-outline align-self-end px-2"
              style={{ height: 39 }}
              onClick={onReset}
              title="Reset filters"
              aria-label="Reset filters"
            >
              <FiRotateCcw size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

