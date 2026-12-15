import { Link, useLocation } from 'react-router-dom';
import { getMyStatus } from '../api';
import { useApi } from '../hooks/useApi.js';
import { claimStatus, foundStatus, lostStatus } from '../utils/status.js';
import { Badge, LoadError, Loading, Page, Thumb } from '../components/ui.jsx';

// One list of cards: claims, lost reports and found reports, newest first.
function toEntries({ claims, lostReports, foundReports }) {
  const claimedItems = new Set(claims.map((c) => c.id_barang));
  return [
    ...claims.map((c) => ({ key: `c${c.id_klaim}`, title: c.nama_barang, foto: c.foto, at: c.dibuat_pada, ...claimStatus(c) })),
    // A lost report whose item the student already claimed is shown by the claim card.
    ...lostReports
      .filter((l) => !(l.id_barang && claimedItems.has(l.id_barang)))
      .map((l) => ({ key: `l${l.id_laporan_hilang}`, title: l.nama_barang, foto: l.foto, at: l.dibuat_pada, ...lostStatus(l) })),
    ...foundReports.map((f) => ({ key: `f${f.id_laporan_temuan}`, title: f.nama_barang, foto: f.foto, at: f.dibuat_pada, ...foundStatus(f) })),
  ].sort((a, b) => b.at.localeCompare(a.at));
}

export default function Status() {
  const { state } = useLocation();
  const { data, loading, error } = useApi(getMyStatus);
  const entries = data ? toEntries(data) : [];

  return (
    <Page title="My Status" gap={12}>
      <p className="lead">Track your reports and claims.</p>
      {state?.notice && <div className="notice" role="status">{state.notice}</div>}
      {loading && <Loading />}
      {error && <LoadError what="your reports and claims" error={error} />}
      {!loading && !error && entries.length === 0 && (
        <p className="muted">You have no reports or claims yet. <Link to="/lapor">Report an item</Link></p>
      )}
      {entries.map((e) => (
        <div key={e.key} className="card status-row">
          <Thumb src={e.foto} className="thumb" />
          <div className="row-text">
            <strong>{e.title}</strong>
            <span className="muted">
              {e.text}
              {e.link && <> <Link to={e.link}>{e.linkText} &#8250;</Link></>}
            </span>
          </div>
          <Badge tone={e.tone}>{e.label}</Badge>
        </div>
      ))}
    </Page>
  );
}
