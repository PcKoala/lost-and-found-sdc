import { Link, useLocation } from 'react-router-dom';
import { getMyStatus } from '../api';
import ReportChat from '../components/ReportChat.jsx';
import { useMessageCounts } from '../hooks/useMessageCounts.js';
import { formatDate } from '../utils/date.js';
import { useApi } from '../hooks/useApi.js';
import { claimStatus, foundStatus, lostStatus } from '../utils/status.js';
import { Badge, LoadError, Loading, Page, ProofPhoto, Thumb } from '../components/ui.jsx';

// One list of cards: claims, lost reports and found reports, newest first.
function toEntries({ claims, lostReports, foundReports }) {
  const claimedItems = new Set(claims.map((c) => c.id_barang));
  return [
    ...claims.map((c) => ({
      key: `c${c.id_klaim}`, title: c.nama_barang, foto: c.foto, at: c.dibuat_pada, proof: c.bukti_foto_url, ...claimStatus(c),
    })),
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
  const counts = useMessageCounts();
  const history = data ? [
    ...data.lostReports.map(r => ({ ...r, type: 'Lost', id: r.id_laporan_hilang,
      location: r.lokasi_kehilangan, date: r.tanggal_kehilangan, status: lostStatus(r) })),
    ...data.foundReports.map(r => ({ ...r, type: 'Found', id: r.id_laporan_temuan,
      location: r.lokasi_ditemukan, date: r.tanggal_ditemukan, status: foundStatus(r) })),
    ...data.claims.map(r => ({ ...r, type: 'Claim', id: r.id_klaim,
      location: r.waktu_lokasi_hilang, date: r.tanggal_klaim, status: claimStatus(r) })),
  ].sort((a, b) => new Date(b.dibuat_pada) - new Date(a.dibuat_pada)) : [];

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
            {e.proof && (
              <div className="proof-preview">
                <span className="muted">Your proof photo (only you and SDC staff can see it):</span>
                <ProofPhoto src={e.proof} className="proof-img-sm" />
              </div>
            )}
          </div>
          <Badge tone={e.tone}>{e.label}</Badge>
        </div>
      ))}
      {data && <section className="card panel history">
        <h2>My activity ({history.length})</h2>
        {!history.length && <span className="muted">No activity yet.</span>}
        {history.map(r => (
          <div className="history-entry" key={r.type + r.id}>
            <div className="history-info">
              <strong>{r.type} · {r.nama_barang}</strong>
              <span className="muted">Submitted {formatDate(r.dibuat_pada)} · #{r.id}</span>
              <details className="details">
                <summary>Show details</summary>
                <p>{r.type} · {formatDate(r.date)} · {r.location}</p>
                <p>{r.deskripsi || r.ciri_khusus}</p>
                {r.tanggal_serah_terima && <p>Collected {formatDate(r.tanggal_serah_terima)}</p>}
              </details>
              {r.type === 'Lost' && <ReportChat id={r.id} count={counts[r.id]} />}
            </div>
            <Badge tone={r.status.tone}>{r.status.label}</Badge>
          </div>
        ))}
      </section>}
    </Page>
  );
}
