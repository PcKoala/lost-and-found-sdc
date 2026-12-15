import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createClaim, getFoundItem, getMyClaimFor } from '../api';
import { useApi } from '../hooks/useApi.js';
import { formatDate } from '../utils/date.js';
import { claimStatus, itemStatus } from '../utils/status.js';
import { invalidProps } from '../utils/form.js';
import { Badge, Field, LoadError, Loading, Page, Thumb } from '../components/ui.jsx';

const lowerFirst = (s = '') => s.charAt(0).toLowerCase() + s.slice(1);
const EMPTY = { ciri_khusus: '', waktu_lokasi_hilang: '', bukti_kepemilikan: '' };

function validate(form) {
  const e = {};
  if (form.ciri_khusus.trim().length < 10) e.ciri_khusus = 'Give at least 10 characters of detail';
  if (form.waktu_lokasi_hilang.trim().length < 3) e.waktu_lokasi_hilang = 'Tell us when and where you lost it';
  if (form.bukti_kepemilikan.trim().length < 3) e.bukti_kepemilikan = 'Describe your proof of ownership';
  return e;
}

export default function Klaim() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: item, loading, error } = useApi(() => getFoundItem(id), [id]);
  const { data: myClaim, loading: claimLoading, error: claimError } = useApi(() => getMyClaimFor(id), [id]);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  if (loading) return <Page title="Item Detail"><Loading /></Page>;
  if (error) {
    return <Page title="Item Detail"><LoadError what="this item" error={error} /><Link to="/barang">Back to Found Items</Link></Page>;
  }
  if (!item) {
    return <Page title="Item Detail"><p className="lead">Item not found. <Link to="/barang">Back to Found Items</Link></p></Page>;
  }

  const set = (name) => (ev) => {
    setForm((f) => ({ ...f, [name]: ev.target.value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  async function onSubmit(ev) {
    ev.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      requestAnimationFrame(() => ev.target.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      await createClaim({
        id_barang: item.id_barang,
        ciri_khusus: form.ciri_khusus.trim(),
        waktu_lokasi_hilang: form.waktu_lokasi_hilang.trim(),
        bukti_kepemilikan: form.bukti_kepemilikan.trim(),
      });
      navigate('/status', { state: { notice: 'Your claim has been submitted. SDC staff will review it.' } });
    } catch (err) {
      setSubmitError(err.message);
      setSubmitting(false);
    }
  }

  const badge = itemStatus(item.status_barang);
  const activeClaim = myClaim && myClaim.status_klaim !== 'ditolak' ? myClaim : null;

  let claimBody;
  if (claimLoading) {
    claimBody = <Loading />;
  } else if (claimError) {
    claimBody = <LoadError what="your claim status" error={claimError} />;
  } else if (activeClaim) {
    const s = claimStatus(activeClaim);
    claimBody = (
      <>
        <div><Badge tone={s.tone}>{s.label}</Badge></div>
        <p className="body-text">
          {activeClaim.tanggal_serah_terima
            ? 'You have collected this item from SDC.'
            : `You already submitted a claim for this item. ${s.text}.`}
        </p>
        <Link to="/status" className="btn btn-primary btn-start">VIEW MY STATUS</Link>
      </>
    );
  } else if (item.status_barang !== 'tersimpan') {
    claimBody = <p className="body-text">This item has already been claimed by its owner.</p>;
  } else {
    claimBody = (
      <form className="claim-form" onSubmit={onSubmit} noValidate>
        {myClaim?.status_klaim === 'ditolak' && (
          <p className="field-error">Your previous claim was rejected. You can submit a new one with more detail.</p>
        )}
        <Field id="c" label="Details only the owner would know" error={errors.ciri_khusus}>
          <textarea id="c" rows={3} maxLength={1000} placeholder="Example: wallet contents, scratches"
            value={form.ciri_khusus} onChange={set('ciri_khusus')} {...invalidProps('c', errors.ciri_khusus)} />
        </Field>
        <Field id="w" label="When and where it was lost" error={errors.waktu_lokasi_hilang}>
          <input id="w" type="text" maxLength={200} placeholder="Example: 4 Dec, canteen 1st floor"
            value={form.waktu_lokasi_hilang} onChange={set('waktu_lokasi_hilang')} {...invalidProps('w', errors.waktu_lokasi_hilang)} />
        </Field>
        <Field id="b" label="Proof of ownership" error={errors.bukti_kepemilikan}>
          <input id="b" type="text" maxLength={1000} placeholder="Old photo, purchase receipt"
            value={form.bukti_kepemilikan} onChange={set('bukti_kepemilikan')} {...invalidProps('b', errors.bukti_kepemilikan)} />
        </Field>
        {submitError && <p className="field-error" role="alert">{submitError}</p>}
        <button type="submit" className="btn btn-primary btn-start" disabled={submitting}>
          {submitting ? 'SUBMITTING…' : 'SUBMIT CLAIM'}
        </button>
      </form>
    );
  }

  return (
    <Page title="Item Detail">
      <p className="lead">Prove that this item belongs to you.</p>
      <div className="detail-wrap">
        <div className="card detail-card">
          <Thumb src={item.foto} alt={item.nama_barang} className="detail-photo" />
          <div><Badge tone={badge.tone}>{badge.label}</Badge></div>
          <h2>{item.nama_barang}</h2>
          <span className="muted">
            {item.nama_kategori} · found at {lowerFirst(item.lokasi_ditemukan)} · {formatDate(item.tanggal_ditemukan)}
          </span>
          <p className="body-text">Distinctive features are hidden for verification.</p>
        </div>
        <div className="card claim-card">
          <h2>Submit Claim</h2>
          {claimBody}
        </div>
      </div>
    </Page>
  );
}
