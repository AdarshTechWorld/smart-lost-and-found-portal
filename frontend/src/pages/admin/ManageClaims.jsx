import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { FiCheck, FiCheckCircle, FiRotateCw, FiX } from 'react-icons/fi';
import {
  adminReviewClaimApi,
  getClaimsApi,
  markItemReturnedApi,
} from '../../services/api';
import { formatDate } from '../../utils/constants';
import PageLoader from '../../components/PageLoader';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';

export default function ManageClaims() {
  const outletCtx = useOutletContext() || {};
  const [claims, setClaims] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [decisionModal, setDecisionModal] = useState(null); // { claim, status }
  const [adminNote, setAdminNote] = useState('');
  const [handoverClaim, setHandoverClaim] = useState(null);
  const [handoverNotes, setHandoverNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const loadClaims = useCallback(async (status) => {
    try {
      const res = await getClaimsApi({ status });
      setClaims(Array.isArray(res) ? res : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getClaimsApi({ status: statusFilter })
      .then((res) => {
        if (active) setClaims(Array.isArray(res) ? res : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const submitDecision = async () => {
    if (!decisionModal) return;
    setBusy(true);
    try {
      await adminReviewClaimApi(decisionModal.claim.id, {
        status: decisionModal.status,
        admin_note: adminNote.trim(),
      });
      setDecisionModal(null);
      setAdminNote('');
      await loadClaims(statusFilter);
      outletCtx.refreshCounts?.();
    } finally {
      setBusy(false);
    }
  };

  const confirmHandover = async () => {
    if (!handoverClaim) return;
    setBusy(true);
    try {
      await markItemReturnedApi(handoverClaim.item_report, {
        handover_to: handoverClaim.claimant_name,
        handover_date: new Date().toISOString().slice(0, 10),
        handover_notes:
          handoverNotes.trim() || 'Claim verified and item handed over.',
      });
      setHandoverClaim(null);
      setHandoverNotes('');
      await loadClaims(statusFilter);
      outletCtx.refreshCounts?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="slf-page-header">
        <div>
          <h2>Manage Ownership Claims</h2>
          <p>
            Verify supporting ownership details carefully before approving a
            claim and recording physical handover.
          </p>
        </div>
      </div>

      <div className="admin-filter-tabs mb-3">
        {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
          <button
            key={st}
            type="button"
            className={`admin-filter-tab ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st === 'ALL' ? 'All Claims' : st.charAt(0) + st.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader message="Loading claims..." />
      ) : claims.length === 0 ? (
        <div className="slf-card slf-empty-state">
          <div className="slf-empty-icon">
            <FiCheckCircle />
          </div>
          <h5 className="fw-bold">No claims in this category</h5>
          <p className="small mb-0">
            Student ownership claims will appear here for review.
          </p>
        </div>
      ) : (
        <div className="d-grid gap-3">
          {claims.map((claim) => (
            <div key={claim.id} className="slf-card">
              <div className="slf-card-body">
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <StatusBadge status={claim.report_type} showDot={false} />
                      <StatusBadge status={claim.status} />
                      {claim.item_status === 'RETURNED' && (
                        <StatusBadge status="RETURNED" />
                      )}
                    </div>
                    <h5 className="fw-bold mb-1 fs-6">{claim.item_name}</h5>
                    <div className="small text-muted">
                      {claim.item_category_name} &middot; {claim.item_location}{' '}
                      &middot; Reported {formatDate(claim.item_date)}
                    </div>
                  </div>

                  <div className="text-md-end small">
                    <div className="fw-semibold text-dark">
                      {claim.claimant_name}
                    </div>
                    <div className="text-muted">{claim.claimant_email}</div>
                    {claim.claimant_roll_number && (
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                        {claim.claimant_roll_number} &middot;{' '}
                        {claim.claimant_department}
                      </div>
                    )}
                  </div>
                </div>

                <div className="admin-review-box mb-3 small">
                  <div
                    className="fw-bold text-muted mb-1"
                    style={{ fontSize: '0.72rem', letterSpacing: '0.04em' }}
                  >
                    SUPPORTING OWNERSHIP DETAILS
                  </div>
                  {claim.claim_description}
                </div>

                {claim.admin_note && (
                  <div className="small text-muted mb-3">
                    <strong>Admin Note:</strong> {claim.admin_note}
                  </div>
                )}

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                  <span className="small text-muted">
                    Submitted {formatDate(claim.created_at)}
                  </span>

                  <div className="d-flex flex-wrap gap-2">
                    {claim.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                          onClick={() => {
                            setDecisionModal({ claim, status: 'REJECTED' });
                            setAdminNote('');
                          }}
                        >
                          <FiX size={14} /> Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-success d-inline-flex align-items-center gap-1"
                          onClick={() => {
                            setDecisionModal({ claim, status: 'APPROVED' });
                            setAdminNote('');
                          }}
                        >
                          <FiCheck size={14} /> Approve Claim
                        </button>
                      </>
                    )}
                    {claim.status === 'APPROVED' &&
                      claim.item_status !== 'RETURNED' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-slf-primary d-inline-flex align-items-center gap-1"
                          onClick={() => {
                            setHandoverClaim(claim);
                            setHandoverNotes('');
                          }}
                        >
                          <FiRotateCw size={14} /> Confirm Handover &amp; Return
                        </button>
                      )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(decisionModal)}
        title={
          decisionModal?.status === 'APPROVED'
            ? 'Approve Ownership Claim'
            : 'Reject Ownership Claim'
        }
        message={`Update claim by ${decisionModal?.claim.claimant_name} for "${decisionModal?.claim.item_name}".`}
        confirmText={
          decisionModal?.status === 'APPROVED' ? 'Approve Claim' : 'Reject Claim'
        }
        variant={decisionModal?.status === 'APPROVED' ? 'success' : 'danger'}
        loading={busy}
        onConfirm={submitDecision}
        onCancel={() => setDecisionModal(null)}
      >
        <label className="form-label small mt-1">
          Administrator Note (Optional)
        </label>
        <textarea
          className="form-control form-control-sm"
          rows={3}
          placeholder={
            decisionModal?.status === 'APPROVED'
              ? 'e.g. Please bring your college ID card to the Student Welfare Cell.'
              : 'Explain briefly why the claim could not be verified.'
          }
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
        />
      </ConfirmModal>

      <ConfirmModal
        isOpen={Boolean(handoverClaim)}
        title="Confirm Physical Handover"
        message={`Mark "${handoverClaim?.item_name}" as RETURNED to ${handoverClaim?.claimant_name}.`}
        confirmText="Confirm Returned"
        variant="info"
        loading={busy}
        onConfirm={confirmHandover}
        onCancel={() => setHandoverClaim(null)}
      >
        <label className="form-label small mt-1">Handover Verification Notes</label>
        <textarea
          className="form-control form-control-sm"
          rows={3}
          placeholder="e.g. Student ID checked and physical item signed over."
          value={handoverNotes}
          onChange={(e) => setHandoverNotes(e.target.value)}
        />
      </ConfirmModal>
    </div>
  );
}
