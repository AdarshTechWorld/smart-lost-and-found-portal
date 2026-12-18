import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiPlusCircle, FiUploadCloud, FiX } from 'react-icons/fi';
import { createItemApi, getCategoriesApi } from '../../services/api';
import {
  CAMPUS_LOCATIONS,
  REPORT_TYPES,
  validateImageFile,
} from '../../utils/constants';

export default function ReportFoundItem() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    item_name: '',
    category: '',
    description: '',
    location: '',
    report_date: new Date().toISOString().slice(0, 10),
    item_image: null,
  });
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getCategoriesApi({ activeOnly: true })
      .then((res) => {
        const list = Array.isArray(res) ? res : [];
        setCategories(list);
        if (list.length) {
          setForm((prev) => ({ ...prev, category: String(list[0].id) }));
        }
      })
      .catch(() => {});
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    setForm((prev) => ({ ...prev, item_image: file }));
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setForm((prev) => ({ ...prev, item_image: null }));
    setPreviewUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.item_name.trim()) {
      setError('Please enter the item name.');
      return;
    }
    if (!form.category) {
      setError('Please select a category.');
      return;
    }
    if (form.description.trim().length < 15) {
      setError('Please provide a description of at least 15 characters.');
      return;
    }
    if (!form.location.trim()) {
      setError('Please specify where the item was found.');
      return;
    }
    if (!form.report_date) {
      setError('Please select the date found.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createItemApi({
        ...form,
        report_type: REPORT_TYPES.FOUND,
      });
      navigate(`/student/items/${created.id}`, {
        state: {
          banner:
            'Found-item report submitted! Thank you for helping the campus community.',
        },
      });
    } catch (err) {
      setError(err.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Link
        to="/student/dashboard"
        className="small fw-medium d-inline-flex align-items-center gap-1 text-muted mb-3"
      >
        <FiArrowLeft size={14} /> Back to Dashboard
      </Link>

      <div className="slf-page-header">
        <div>
          <h2 className="d-flex align-items-center gap-2">
            <FiPlusCircle style={{ color: 'var(--slf-navy)' }} />
            Report Found Item
          </h2>
          <p>
            List an item you discovered on campus so its rightful owner can
            claim it through verified administrator handover.
          </p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="slf-card">
            <div className="slf-card-body">
              {error && (
                <div className="alert alert-danger py-2 px-3 small" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <div className="row g-3">
                  <div className="col-md-7">
                    <label className="form-label">Item Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. MCA Student ID Card with Blue Lanyard"
                      value={form.item_name}
                      onChange={(e) =>
                        setForm({ ...form, item_name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="col-md-5">
                    <label className="form-label">Category *</label>
                    <select
                      className="form-select"
                      value={form.category}
                      onChange={(e) =>
                        setForm({ ...form, category: e.target.value })
                      }
                      required
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.category_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label">Description *</label>
                    <textarea
                      className="form-control"
                      rows={4}
                      placeholder="Describe visible traits (color, brand, condition). Hold back one unique detail so the admin can verify genuine ownership claims."
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="col-md-7">
                    <label className="form-label">Location Found *</label>
                    <input
                      type="text"
                      className="form-control"
                      list="found-campus-locations"
                      placeholder="e.g. Central Library"
                      value={form.location}
                      onChange={(e) =>
                        setForm({ ...form, location: e.target.value })
                      }
                      required
                    />
                    <datalist id="found-campus-locations">
                      {CAMPUS_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc} />
                      ))}
                    </datalist>
                  </div>

                  <div className="col-md-5">
                    <label className="form-label">Date Found *</label>
                    <input
                      type="date"
                      className="form-control"
                      max={new Date().toISOString().slice(0, 10)}
                      value={form.report_date}
                      onChange={(e) =>
                        setForm({ ...form, report_date: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label">
                      Photograph (Optional &middot; JPG, PNG, WEBP up to 5 MB)
                    </label>
                    {previewUrl ? (
                      <div className="position-relative d-inline-block">
                        <img
                          src={previewUrl}
                          alt="Preview"
                          className="upload-preview"
                        />
                        <button
                          type="button"
                          onClick={clearImage}
                          className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2 rounded-circle p-1"
                          aria-label="Remove image"
                        >
                          <FiX size={14} />
                        </button>
                      </div>
                    ) : (
                      <label className="upload-dropzone d-block mb-0">
                        <input
                          type="file"
                          className="d-none"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImageChange}
                        />
                        <FiUploadCloud
                          size={28}
                          style={{ color: 'var(--slf-navy)' }}
                          className="mb-2"
                        />
                        <div className="fw-semibold small">
                          Click to upload a photo of the found item
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                          Optional, JPG/PNG/WEBP under 5 MB
                        </div>
                      </label>
                    )}
                  </div>
                </div>

                <div className="d-flex justify-content-end gap-2 mt-4">
                  <Link to="/student/dashboard" className="btn btn-slf-outline">
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    className="btn btn-slf-primary"
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting Report...' : 'Submit Found Report'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="slf-card">
            <div className="slf-card-header">
              <h3 className="slf-card-title">Safe Handover Guidelines</h3>
            </div>
            <div className="slf-card-body small text-muted">
              <ul className="ps-3 mb-3 d-grid gap-2">
                <li>
                  For high-value items (wallets, ID cards, electronics), deposit
                  them safely at the <strong>Student Welfare Cell</strong>.
                </li>
                <li>
                  Avoid revealing every unique identifying mark in the public
                  listing so ownership claims remain verifiable.
                </li>
                <li>
                  An administrator approves claims and confirms physical
                  handover before marking the report <strong>Returned</strong>.
                </li>
              </ul>
              <div className="admin-alert-bar">
                Match suggestions never trigger an automatic handover.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

