import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiSearch } from 'react-icons/fi';
import { getCategoriesApi, getItemsApi } from '../../services/api';
import SearchBar from '../../components/SearchBar';
import ItemCard from '../../components/ItemCard';
import PageLoader from '../../components/PageLoader';

const INITIAL_FILTERS = {
  search: '',
  report_type: 'ALL',
  category: 'ALL',
  location: '',
  date_from: '',
};

export default function BrowseItems() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCategoriesApi({ activeOnly: true })
      .then((res) => setCategories(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, []);

  const fetchItems = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const res = await getItemsApi({
        ...activeFilters,
        approvedOnly: true,
      });
      setItems(Array.isArray(res) ? res : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems(filters);
    }, 200);
    return () => clearTimeout(timer);
  }, [filters, fetchItems]);

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>Browse Approved Reports</h2>
          <p>
            Search verified lost and found reports submitted across campus.
            Personal contact details are hidden for privacy.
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

      <SearchBar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
        categories={categories}
      />

      {loading ? (
        <PageLoader message="Searching campus reports..." />
      ) : items.length === 0 ? (
        <div className="slf-card slf-empty-state">
          <div className="slf-empty-icon">
            <FiSearch />
          </div>
          <h5 className="fw-bold">No matching approved items found</h5>
          <p className="mb-3 small">
            Try clearing some filters or submit a new report if your item is not
            listed yet.
          </p>
          <button
            type="button"
            className="btn btn-slf-outline btn-sm"
            onClick={() => setFilters(INITIAL_FILTERS)}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="d-flex align-items-center justify-content-between mb-3">
            <span className="small text-muted fw-medium">
              Showing <strong>{items.length}</strong> approved{' '}
              {items.length === 1 ? 'report' : 'reports'}
            </span>
          </div>

          <div className="row g-3">
            {items.map((item) => (
              <div key={item.id} className="col-12 col-sm-6 col-xl-4">
                <ItemCard
                  item={item}
                  detailPath={`/student/items/${item.id}`}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

