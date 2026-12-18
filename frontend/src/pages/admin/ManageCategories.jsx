import { useEffect, useState } from 'react';
import { FiEdit2, FiFolder, FiPlus, FiTrash2 } from 'react-icons/fi';
import {
  createCategoryApi,
  deleteCategoryApi,
  getCategoriesApi,
  updateCategoryApi,
} from '../../services/api';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';

export default function ManageCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ category_name: '', description: '' });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCategories = async () => {
    try {
      const res = await getCategoriesApi();
      setCategories(Array.isArray(res) ? res : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getCategoriesApi()
      .then((res) => {
        if (active) setCategories(Array.isArray(res) ? res : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.category_name.trim()) {
      setError('Category name is required.');
      return;
    }

    setSubmitting(true);
    try {
      if (editing) {
        await updateCategoryApi(editing.id, {
          category_name: form.category_name.trim(),
          description: form.description.trim(),
        });
      } else {
        await createCategoryApi(form);
      }
      setForm({ category_name: '', description: '' });
      setEditing(null);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Unable to save category.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (cat) => {
    await updateCategoryApi(cat.id, { is_active: !cat.is_active });
    await loadCategories();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    try {
      await deleteCategoryApi(deleteTarget.id);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Cannot delete category.');
      setDeleteTarget(null);
    }
  };

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>Manage Item Categories</h2>
          <p>
            Maintain consistent categories used in report forms, search filters,
            and rule-based matching.
          </p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-4">
          <div className="slf-card">
            <div className="slf-card-header">
              <h3 className="slf-card-title d-flex align-items-center gap-2">
                {editing ? <FiEdit2 /> : <FiPlus />}
                {editing ? 'Edit Category' : 'Add Category'}
              </h3>
            </div>
            <div className="slf-card-body">
              {error && (
                <div className="alert alert-danger py-2 px-3 small">{error}</div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label">Category Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Lab Equipment"
                    value={form.category_name}
                    onChange={(e) =>
                      setForm({ ...form, category_name: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Short description of items covered..."
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>
                <div className="d-flex gap-2">
                  {editing && (
                    <button
                      type="button"
                      className="btn btn-slf-outline flex-fill"
                      onClick={() => {
                        setEditing(null);
                        setForm({ category_name: '', description: '' });
                        setError('');
                      }}
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="btn btn-slf-primary flex-fill"
                    disabled={submitting}
                  >
                    {submitting
                      ? 'Saving...'
                      : editing
                        ? 'Update'
                        : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-8">
          {loading ? (
            <PageLoader message="Loading categories..." />
          ) : (
            <div className="slf-card">
              <div className="table-responsive">
                <table className="table slf-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Reports</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((cat) => (
                      <tr key={cat.id}>
                        <td>
                          <div className="fw-semibold d-flex align-items-center gap-2">
                            <FiFolder style={{ color: 'var(--slf-navy)' }} />
                            {cat.category_name}
                          </div>
                          {cat.description && (
                            <div
                              className="text-muted"
                              style={{ fontSize: '0.77rem' }}
                            >
                              {cat.description}
                            </div>
                          )}
                        </td>
                        <td className="small fw-semibold">
                          {cat.items_count ?? 0}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn p-0 border-0 bg-transparent"
                            onClick={() => handleToggleActive(cat)}
                            title="Click to toggle active status"
                          >
                            <StatusBadge
                              status={cat.is_active ? 'ACTIVE' : 'INACTIVE'}
                            />
                          </button>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-slf-outline py-1 px-2"
                              onClick={() => {
                                setEditing(cat);
                                setForm({
                                  category_name: cat.category_name,
                                  description: cat.description || '',
                                });
                                setError('');
                              }}
                              title="Edit category"
                            >
                              <FiEdit2 size={14} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger py-1 px-2"
                              onClick={() => setDeleteTarget(cat)}
                              title="Delete category"
                            >
                              <FiTrash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Delete "${deleteTarget?.category_name}"? Categories linked to existing reports cannot be deleted.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
