import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createClaim, getFoundItem, getMyClaimFor } from '../api';
import { useApi } from '../hooks/useApi.js';
import { formatDate } from '../utils/date.js';
import { claimStatus, itemStatus } from '../utils/status.js';
import { invalidProps } from '../utils/form.js';
import { Badge, Field, LoadError, Loading, Page, Thumb } from '../components/ui.jsx';

const lowerFirst = (s = '') => s.charAt(0).toLowerCase() + s.slice(1);
const EMPTY = { ciri_khusus: '', waktu_lokasi_hilang: '', bukti_kepemilikan: '', bukti_foto: null };
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_MB = 5;

function validate(form) {
  const e = {};
  if (form.ciri_khusus.trim().length < 10) e.ciri_khusus = 'Give at least 10 characters of detail';
  if (form.waktu_lokasi_hilang.trim().length < 3) e.waktu_lokasi_hilang = 'Tell us when and where you lost it';
  if (form.bukti_kepemilikan.trim().length < 3) e.bukti_kepemilikan = 'Describe your proof of ownership';
  // Optional. The server checks the real file content again.
  if (form.bukti_foto && !PHOTO_TYPES.includes(form.bukti_foto.type)) e.bukti_foto = 'File must be in jpg/jpeg/png/webp';
  else if (form.bukti_foto && form.bukti_foto.size > MAX_PHOTO_MB * 1024 * 1024) e.bukti_foto = `File must be ${MAX_PHOTO_MB} MB or smaller`;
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
  const fileInput = useRef(null);

  // Local preview of the chosen proof photo; the object URL is released when the file changes.
  const preview = useMemo(
    () => (form.bukti_foto && PHOTO_TYPES.includes(form.bukti_foto.type) ? URL.createObjectURL(form.bukti_foto) : null),
    [form.bukti_foto],
  );
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  if (loading) return <Page title="Item Detail"><Loading /></Page>;
  if (error) {
    return <Page title="Item Detail"><LoadError what="this item" error={error} /><Link to="/barang">Back to Found Items</Link></Page>;
  }
  if (!item) {
    return <Page title="Item Detail"><p className="lead">Item not found. <Link to="/barang">Back to Found Items</Link></p></Page>;
  }

  const set = (name) => (ev) => {
    const value = ev.target.type === 'file' ? ev.target.files[0] ?? null : ev.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  function removePhoto() {
    setForm((f) => ({ ...f, bukti_foto: null }));
    setErrors((er) => ({ ...er, bukti_foto: undefined }));
    if (fileInput.current) fileInput.current.value = '';
  }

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
        bukti_foto: form.bukti_foto,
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
        <Field id="b" label="Proof of ownership (description)" error={errors.bukti_kepemilikan}>
          <input id="b" type="text" maxLength={1000} placeholder="Old photo, purchase receipt"
            value={form.bukti_kepemilikan} onChange={set('bukti_kepemilikan')} {...invalidProps('b', errors.bukti_kepemilikan)} />
        </Field>
        <div className="field">
          <label htmlFor="bf">Proof photo (optional)</label>
          <label className={`file-box${errors.bukti_foto ? ' invalid' : ''}`}>
            <span className="file-btn">File &#8964;</span>
            <span className={`file-name${form.bukti_foto ? '' : ' empty'}`}>{form.bukti_foto ? form.bukti_foto.name : 'Browse File'}</span>
            <input id="bf" ref={fileInput} type="file" className="sr-only" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={set('bukti_foto')} aria-invalid={errors.bukti_foto ? true : undefined} aria-describedby="bf-hint" />
          </label>
          <span className="field-error" id="bf-hint">
            {errors.bukti_foto || 'jpg/jpeg/png/webp, max 5 MB. Only SDC staff will see it.'}
          </span>
          {form.bukti_foto && (
            <div className="proof-preview">
              {preview && <img src={preview} alt="Selected proof photo" className="proof-img" />}
              <button type="button" className="btn btn-outline" onClick={removePhoto}>Remove photo</button>
            </div>
          )}
        </div>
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
