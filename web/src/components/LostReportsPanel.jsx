import { useEffect, useState } from 'react';
import { getCategories, getLostReports, markLostFound, returnLostItem } from '../api';
import { useApi } from '../hooks/useApi.js';
import { formatDate } from '../utils/date.js';
import { lostStatus } from '../utils/status.js';
import { Badge, LoadError, Loading, Thumb } from './ui.jsx';
import { SearchIcon } from './icons.jsx';
import ReportChat from './ReportChat.jsx';
import { useMessageCounts } from '../hooks/useMessageCounts.js';

const STATUS_OPTIONS = [['', 'All statuses'], ['dicari', 'Searching'], ['cocok', 'Found'], ['selesai', 'Completed']];

// SDC dashboard: every lost report, with the reporter's contact.
export default function LostReportsPanel() {
  const counts = useMessageCounts();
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
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState('');

  async function updateReport(report, searching) {
    setBusy(report.id_laporan_hilang);
    setNotice('');
    setActionError('');
    try {
      const action = searching ? markLostFound : returnLostItem;
      await action(report.id_laporan_hilang);
      setNotice(searching
        ? `${report.nama_barang} marked as Found. ${report.nama_mahasiswa} can see the update in My Status.`
        : `${report.nama_barang} was returned to the owner.`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(null);
    }
  }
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

      {actionError && <p role="alert" className="field-error">{actionError}</p>}
      {notice && <div className="notice" role="status">{notice}</div>}
      {loading && !reports && <Loading />}
      {error && <LoadError what="the lost reports" error={error} />}
      {!loading && !error && count === 0 && (
        <p className="muted action-empty">{filtered ? 'No lost reports match these filters.' : 'No lost reports yet.'}</p>
      )}

      {reports?.map((r) => {
        const st = lostStatus(r);
        const searching = r.status_laporan === 'dicari';
        return (
          <div key={r.id_laporan_hilang} className="action-row lost-row">
            <Thumb src={r.foto} alt={r.nama_barang} className="thumb-sm" />
            <div className="action-text">
              <strong>
                <Badge tone={searching ? 'orange' : 'blue'}>{searching ? 'Lost' : 'Found'}</Badge> {r.nama_barang}
              </strong>
              <span className="muted">
                {r.nama_mahasiswa} · {r.nim} · reported {formatDate(r.dibuat_pada)}
              </span>
              <div className="lost-meta">
                {r.status_laporan === 'cocok'
                  ? !r.id_barang && <Badge tone="orange">Awaiting pickup</Badge>
                  : <Badge tone={st.tone}>{st.label}</Badge>}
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
            <ReportChat staff id={r.id_laporan_hilang} count={counts[r.id_laporan_hilang]}>
              {!r.id_barang && (searching || r.status_laporan === 'cocok') && (
                <button type="button" className="btn btn-primary" disabled={busy !== null}
                  onClick={() => updateReport(r, searching)}>
                  {busy === r.id_laporan_hilang ? 'Saving...' : searching ? 'Found' : 'Mark as returned to owner'}
                </button>
              )}
            </ReportChat>
          </div>
        );
      })}
    </section>
  );
}
