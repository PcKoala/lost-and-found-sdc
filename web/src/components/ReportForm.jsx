import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createFoundReport, createLostReport, getCategories, getCurrentStudent } from '../api';
import { useApi } from '../hooks/useApi.js';
import { todayISO } from '../utils/date.js';
import { invalidProps } from '../utils/form.js';
import { Field, LoadError, Page } from './ui.jsx';

// no_hp: null = not typed yet, so the saved profile number is shown.
const EMPTY = { no_hp: null, nama_barang: '', id_kategori: '', tanggal: '', lokasi: '', deskripsi: '', yes: false, foto: null };
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_MB = 5;

function validate(form, isLost) {
  const e = {};
  const phone = form.no_hp.trim();
  if (phone && !/^62\d{8,13}$/.test(phone)) e.no_hp = 'Use digits only, starting with 62. Example: 6281234567890';
  else if (!phone && isLost && form.yes) e.no_hp = 'Phone number is required to be contacted via WhatsApp';
  if (form.nama_barang.trim().length < 3) e.nama_barang = 'Item name must be at least 3 characters';
  if (!form.id_kategori) e.id_kategori = 'Select a category';
  if (!form.tanggal) e.tanggal = isLost ? 'Select the date you lost it' : 'Select the date you found it';
  else if (form.tanggal > todayISO()) e.tanggal = 'Date cannot be in the future';
  if (form.lokasi.trim().length < 3) e.lokasi = 'Location is required';
  if (form.deskripsi.trim().length < 10) e.deskripsi = 'Describe the item in at least 10 characters';
  if (!form.foto && !isLost) e.foto = 'Upload a photo of the item';
  if (form.foto && !PHOTO_TYPES.includes(form.foto.type)) e.foto = 'File must be in jpg/jpeg/png/webp';
  else if (form.foto && form.foto.size > MAX_PHOTO_MB * 1024 * 1024) e.foto = `File must be ${MAX_PHOTO_MB} MB or smaller`;
  return e;
}

// Lapor (kind="lost") and Temuan (kind="found") share this form.
export default function ReportForm({ kind }) {
  const isLost = kind === 'lost';
  const navigate = useNavigate();
  const { state: navState } = useLocation();
  const { data: student, error: studentError } = useApi(getCurrentStudent);
  const { data: categories, error: categoriesError } = useApi(getCategories);
  // "I Found This" on Lost Items opens this form with the item name and category filled in.
  const [form, setForm] = useState(() => {
    const p = !isLost && navState?.prefill;
    return p ? { ...EMPTY, nama_barang: String(p.nama_barang ?? '').slice(0, 100), id_kategori: String(p.id_kategori ?? '') } : EMPTY;
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const formRef = useRef(null);

  const phone = form.no_hp ?? student?.no_hp ?? '';

  const set = (name) => (ev) => {
    const value = ev.target.type === 'file' ? ev.target.files[0] ?? null : ev.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  async function onSubmit(ev) {
    ev.preventDefault();
    const found = validate({ ...form, no_hp: phone }, isLost);
    setErrors(found);
    if (Object.keys(found).length) {
      // Move focus to the first field with an error.
      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    const data = {
      no_hp: phone.trim(), nama_barang: form.nama_barang.trim(), id_kategori: form.id_kategori,
      tanggal: form.tanggal, lokasi: form.lokasi.trim(), deskripsi: form.deskripsi.trim(), foto: form.foto,
    };
    try {
      if (isLost) await createLostReport({ ...data, kontak_wa: form.yes });
      else await createFoundReport({ ...data, diserahkan_ke_sdc: form.yes });
      navigate('/status', {
        state: { notice: isLost ? 'Your lost item report has been submitted.' : 'Your found item report has been submitted. Thank you!' },
      });
    } catch (err) {
      setSubmitError(err.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  }

  const readOnly = (id, label, value) => (
    <Field id={id} label={label}><input id={id} type="text" className="input" value={value ?? ''} readOnly /></Field>
  );

  return (
    <Page title={isLost ? 'Report lost item' : 'Report found item'}>
      <div className="form-panel">
        <form ref={formRef} className="form-stack" onSubmit={onSubmit} noValidate>
          <div className="tabs" role="group" aria-label="Report type">
            <Link to="/lapor" className={`btn btn-tab ${isLost ? 'btn-primary' : 'btn-outline'}`} aria-current={isLost ? 'page' : undefined}>Lost</Link>
            <Link to="/temuan" className={`btn btn-tab ${!isLost ? 'btn-primary' : 'btn-outline'}`} aria-current={!isLost ? 'page' : undefined}>Found</Link>
          </div>

          {studentError && <LoadError what="your student details" error={studentError} />}
          {categoriesError && <LoadError what="the categories" error={categoriesError} />}
          <div className="form-grid">
            {readOnly('nim', 'Student ID', student?.nim)}
            {readOnly('nm', 'Name', student?.nama_mahasiswa?.toUpperCase())}
            {readOnly('kp', 'Campus Area', student?.kampus)}
            {readOnly('fk', 'Faculty', student?.fakultas)}
            {readOnly('em', 'Email', student?.email)}

            <Field id="wa" label="Phone Number (WhatsApp)" error={errors.no_hp}>
              <input id="wa" type="tel" inputMode="numeric" placeholder="Input your phone number. ex: 6281234567890"
                value={phone} onChange={set('no_hp')} {...invalidProps('wa', errors.no_hp)} />
            </Field>
            <Field id="nb" label="Item name" error={errors.nama_barang}>
              <input id="nb" type="text" placeholder="Example: black wallet" maxLength={100}
                value={form.nama_barang} onChange={set('nama_barang')} {...invalidProps('nb', errors.nama_barang)} />
            </Field>
            <Field id="kt" label="Category" error={errors.id_kategori}>
              <select id="kt" value={form.id_kategori} onChange={set('id_kategori')} {...invalidProps('kt', errors.id_kategori)}>
                <option value="">Select category</option>
                {categories?.map((c) => <option key={c.id_kategori} value={c.id_kategori}>{c.nama_kategori}</option>)}
              </select>
            </Field>
            <Field id="tg" label={isLost ? 'Date lost' : 'Date found'} error={errors.tanggal}>
              <input id="tg" type="date" max={todayISO()} value={form.tanggal} onChange={set('tanggal')} {...invalidProps('tg', errors.tanggal)} />
            </Field>
            <Field id="lk" label={isLost ? 'Approximate location lost' : 'Location found'} error={errors.lokasi}>
              <input id="lk" type="text" placeholder="Building, floor, room" maxLength={150}
                value={form.lokasi} onChange={set('lokasi')} {...invalidProps('lk', errors.lokasi)} />
            </Field>
            <Field id="ds" label="Description" span={2} error={errors.deskripsi}>
              <textarea id="ds" rows={3} maxLength={1000} placeholder="Color, brand, distinctive features"
                value={form.deskripsi} onChange={set('deskripsi')} {...invalidProps('ds', errors.deskripsi)} />
            </Field>
          </div>

          <fieldset className="radio-group">
            <legend>{isLost ? 'Do you want to be contacted via WhatsApp?' : 'Has the item been delivered to SDC?'}</legend>
            <div className="radio-row">
              <label className="radio">
                <input type="radio" name="q" checked={form.yes} onChange={() => setForm((f) => ({ ...f, yes: true }))} />Yes
              </label>
              <label className="radio">
                <input type="radio" name="q" checked={!form.yes} onChange={() => setForm((f) => ({ ...f, yes: false }))} />No
              </label>
            </div>
          </fieldset>

          <div className="field upload">
            <label htmlFor="ft">Upload Photo{isLost ? ' (optional)' : ''}</label>
            <label className={`file-box${errors.foto ? ' invalid' : ''}`}>
              <span className="file-btn">File &#8964;</span>
              <span className={`file-name${form.foto ? '' : ' empty'}`}>{form.foto ? form.foto.name : 'Browse File'}</span>
              <input id="ft" type="file" className="sr-only" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={set('foto')} aria-invalid={errors.foto ? true : undefined} aria-describedby="ft-hint" />
            </label>
            <span className="field-error" id="ft-hint">{errors.foto || 'File must be in jpg/jpeg/png/webp, max 5 MB'}</span>
          </div>

          {submitError && <p className="field-error" role="alert">{submitError}</p>}

          <div className="form-submit">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'SUBMITTING…' : 'SUBMIT'}
            </button>
          </div>
        </form>
      </div>
    </Page>
  );
}
