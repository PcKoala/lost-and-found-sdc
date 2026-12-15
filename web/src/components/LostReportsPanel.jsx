import { useEffect, useState } from 'react';
import { getCategories, getLostReports, getMatchCandidates, notifyOwner } from '../api';
import { useApi } from '../hooks/useApi.js';
import { formatDate } from '../utils/date.js';
import { lostStatus } from '../utils/status.js';
import { Badge, LoadError, Loading, Thumb } from './ui.jsx';
import { SearchIcon } from './icons.jsx';

const STATUS_OPTIONS = [['', 'All statuses'], ['dicari', 'Searching (dicari)'], ['cocok', 'Match found (cocok)'], ['selesai', 'Completed (selesai)']];

// SDC dashboard: every lost report, with the reporter's contact, and a manual match.
export default function LostReportsPanel() {
  const [status, setStatus] = useState('');
  const [kategori, setKategori] = useState('');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setSearch(q), 250);
    return () => clearTimeout(t);
  }, [q]);
  const { data: categories } = useApi(getCategories);
  const { data: reports, loading, error } = useApi(
    () => getLostReports({ status, id_kategori: kategori, q: search }), [status, kategori, search]);
  const [openPicker, setOpenPicker] = useState(null);
  const [notice, setNotice] = useState('');

  const filtered = status !== '' || kategori !== '' || q !== '';
  const count = reports?.length ?? 0;

  return (
    <section className="card panel" aria-labelledby="lost-title">
      <h2 id="lost-title">Lost reports</h2>
      <div className="filter-bar lost-filters" role="search">
        <div className="field filter-search">
          <label htmlFor="lost-q">Search item</label>
          <div className="search-wrap">
            <SearchIcon />
            <input id="lost-q" type="search" className="input" placeholder="Type item name" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="field filter-cat">
          <label htmlFor="lost-status">Status</label>
          <select id="lost-status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="field filter-cat">
          <label htmlFor="lost-kat">Category</label>
          <select id="lost-kat" className="input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
            <option value="">All categories</option>
            {categories?.map((c) => <option key={c.id_kategori} value={c.id_kategori}>{c.nama_kategori}</option>)}
          </select>
        </div>
        <div className="filter-meta">
          <button type="button" className="link-btn" disabled={!filtered}
            onClick={() => { setStatus(''); setKategori(''); setQ(''); }}>Reset</button>
          {!loading && !error && <span className="result-count" aria-live="polite">{count} {count === 1 ? 'report' : 'reports'}</span>}
        </div>
      </div>

      {notice && <div className="notice" role="status">{notice}</div>}
      {loading && !reports && <Loading />}
      {error && <LoadError what="the lost reports" error={error} />}
      {!loading && !error && count === 0 && (
        <p className="muted action-empty">{filtered ? 'No lost reports match these filters.' : 'No lost reports yet.'}</p>
      )}

      {reports?.map((r) => {
        const st = lostStatus(r);
        const open = openPicker === r.id_laporan_hilang;
        return (
          <div key={r.id_laporan_hilang} className="action-row lost-row">
            <Thumb src={r.foto} alt={r.nama_barang} className="thumb-sm" />
            <div className="action-text">
              <strong>{r.nama_barang}</strong>
              <span className="muted">
                {r.nama_mahasiswa} · {r.nim} · reported {formatDate(r.dibuat_pada)}
              </span>
              <div className="lost-meta">
                <Badge tone={st.tone}>{st.label}</Badge>
                <span className="item-chip">{r.nama_kategori}</span>
                {r.kontak_wa && <Badge tone="green">Prefers WhatsApp</Badge>}
              </div>
              <details className="details">
                <summary>Show details</summary>
                <dl>
                  <div className="dl-row"><dt>Date lost</dt><dd>{formatDate(r.tanggal_kehilangan) || '–'}</dd></div>
                  <div className="dl-row"><dt>Place lost</dt><dd>{r.lokasi_kehilangan || '–'}</dd></div>
                  <div className="dl-row"><dt>Description</dt><dd>{r.deskripsi || '–'}</dd></div>
                  <div className="dl-row"><dt>Phone</dt><dd>{r.no_hp || '–'}</dd></div>
                  <div className="dl-row"><dt>Email</dt><dd>{r.email}</dd></div>
                  {r.matched_item && <div className="dl-row"><dt>Matched with</dt><dd>{r.matched_item}</dd></div>}
                </dl>
              </details>
            </div>
            {r.status_laporan === 'dicari' && (
              <div className="btn-row">
                <button type="button" className={`btn ${open ? 'btn-outline' : 'btn-primary'}`} aria-expanded={open}
                  onClick={() => { setNotice(''); setOpenPicker(open ? null : r.id_laporan_hilang); }}>
                  {open ? 'Close' : 'Match with stored item'}
                </button>
              </div>
            )}
            {open && (
              <MatchPicker report={r} onMatched={(item) => {
                setOpenPicker(null);
                setNotice(`Matched "${r.nama_barang}" with "${item.nama_barang}". ${r.nama_mahasiswa} was notified in the app (My Status). No email or WhatsApp is sent.`);
              }} />
            )}
          </div>
        );
      })}
    </section>
  );
}

// Stored items for one lost report: same category first, others below.
function MatchPicker({ report, onMatched }) {
  const { data, loading, error } = useApi(() => getMatchCandidates(report.id_laporan_hilang), [report.id_laporan_hilang]);
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState('');

  async function match(item) {
    setBusy(item.id_barang);
    setActionError('');
    try {
      await notifyOwner(report.id_laporan_hilang, item.id_barang);
      onMatched(item);
    } catch (err) {
      setActionError(err.message);
      setBusy(null);
    }
  }

  const items = data?.items ?? [];
  const same = items.filter((i) => i.same_category);
  const other = items.filter((i) => !i.same_category);

  const list = (rows) => rows.map((i) => (
    <li key={i.id_barang} className="picker-row">
      <Thumb src={i.foto} alt={i.nama_barang} className="thumb-sm" />
      <div className="action-text">
        <strong>{i.nama_barang}</strong>
        <span className="muted">
          {i.nama_kategori} · found {formatDate(i.tanggal_ditemukan) || '–'}{i.lokasi_ditemukan ? ` at ${i.lokasi_ditemukan}` : ''}
        </span>
        {i.deskripsi && <span className="picker-features">Features: {i.deskripsi}</span>}
      </div>
      <button type="button" className="btn btn-primary btn-sm" disabled={busy !== null} onClick={() => match(i)}>
        {busy === i.id_barang ? 'Matching…' : 'Match'}
      </button>
    </li>
  ));

  return (
    <div className="picker" role="region" aria-label={`Stored items for ${report.nama_barang}`}>
      <p className="picker-head">Pick the stored item that belongs to {report.nama_mahasiswa}. The owner is notified in the app.</p>
      {actionError && <p className="field-error" role="alert">{actionError}</p>}
      {loading && <Loading />}
      {error && <LoadError what="the stored items" error={error} />}
      {!loading && !error && items.length === 0 && <p className="muted">No stored items are available to match.</p>}
      {same.length > 0 && (<><h3>Same category ({report.nama_kategori})</h3><ul>{list(same)}</ul></>)}
      {other.length > 0 && (<><h3>Other categories</h3><ul>{list(other)}</ul></>)}
    </div>
  );
}
