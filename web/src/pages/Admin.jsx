import { useEffect, useState } from 'react';
import {
  acceptFoundReport, approveClaim, dismissMatch, emitDataChange, getActionItems, getDashboardStats,
  markCollected, notifyOwner, rejectClaim, rejectFoundReport,
} from '../api';
import { useApi } from '../hooks/useApi.js';
import { formatDate } from '../utils/date.js';
import { LoadError, Loading, Page, Thumb } from '../components/ui.jsx';
import LostReportsPanel from '../components/LostReportsPanel.jsx';

// New reports from students show up without a manual refresh.
const REFRESH_MS = 15000;

// How each kind of task looks and which buttons it gets.
const TASKS = {
  found: (t) => ({
    title: `Found: ${t.nama_barang.toLowerCase()}`,
    subtitle: `Reported by ${t.pelapor}${t.diserahkan_ke_sdc ? '' : ' · not yet delivered to SDC'}`,
    details: [
      ['Category', t.nama_kategori], ['Date found', formatDate(t.tanggal_ditemukan)],
      ['Location', t.lokasi_ditemukan], ['Description', t.deskripsi],
    ],
    actions: [
      ['Accept item', () => acceptFoundReport(t.id_laporan_temuan), true],
      ['Reject', () => rejectFoundReport(t.id_laporan_temuan)],
    ],
  }),
  match: (t) => ({
    title: `Match: ${t.nama_barang.toLowerCase()}`,
    subtitle: `Similar to a lost report by ${t.pemilik}`,
    details: [
      ['Lost report', `${t.lost.nama_barang} · ${t.lost.lokasi_kehilangan} · ${formatDate(t.lost.tanggal_kehilangan)}`],
      ['Owner says', t.lost.deskripsi], ['Item features', t.deskripsi_barang],
    ],
    actions: [
      ['Notify owner', () => notifyOwner(t.id_laporan_hilang, t.id_barang), true,
        `${t.pemilik} was notified in the app (My Status). No email or WhatsApp is sent.`],
      ['Reject', () => dismissMatch(t.id_laporan_hilang, t.id_barang)],
    ],
  }),
  claim: (t) => ({
    title: `Claim: ${t.nama_barang.toLowerCase()}`,
    subtitle: `Submitted by ${t.pengklaim}`,
    details: [
      ['Owner knows', t.ciri_khusus], ['Lost', t.waktu_lokasi_hilang],
      ['Proof', t.bukti_kepemilikan], ['Item features', t.deskripsi_barang],
    ],
    actions: [
      ['Approve claim', () => approveClaim(t.id_klaim), true],
      ['Reject', () => rejectClaim(t.id_klaim)],
    ],
  }),
  handover: (t) => ({
    title: `Handover: ${t.nama_barang.toLowerCase()}`,
    subtitle: `Claim by ${t.pengklaim} approved, waiting for pickup`,
    details: [['Proof', t.bukti_kepemilikan]],
    actions: [['Mark as collected', () => markCollected(t.id_klaim), true]],
  }),
};

export default function Admin() {
  const { data: stats, error: statsError } = useApi(getDashboardStats);
  const { data: tasks, loading, error: tasksError } = useApi(getActionItems);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reload the dashboard every 15 s while the tab is visible, and when the tab gets focus.
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') emitDataChange(); };
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);

  async function run(key, action, done) {
    setBusy(key);
    setError('');
    setNotice('');
    try {
      await action();
      if (done) setNotice(done);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  const statCards = [
    ['Pending found items', stats?.pendingFound, '#F69729'],
    ['Incoming claims', stats?.incomingClaims, '#0097DA'],
    ['Stored items', stats?.storedItems, '#014769'],
    ['Open lost reports', stats?.openLostReports, '#8A8F98'],
  ];

  return (
    <Page title="Dashboard SDC">
      <p className="lead">SDC staff only.</p>
      {statsError && <LoadError what="the counts" error={statsError} />}
      <div className="stats">
        {statCards.map(([label, value, color]) => (
          <div key={label} className="card stat" style={{ borderTopColor: color }}>
            <div className="stat-label">{label}</div>
            <strong>{value ?? '–'}</strong>
          </div>
        ))}
      </div>
      <div className="card panel">
        <h2>Needs action</h2>
        {notice && <div className="notice" role="status">{notice}</div>}
        {error && <p className="field-error" role="alert">{error}</p>}
        {loading && <Loading />}
        {tasksError && <LoadError what="the task list" error={tasksError} />}
        {!loading && tasks?.length === 0 && <p className="muted action-empty">Nothing needs action right now.</p>}
        {tasks?.map((t) => {
          const view = TASKS[t.type](t);
          return (
            <div key={t.key} className="action-row">
              <Thumb src={t.foto} className="thumb-sm" />
              <div className="action-text">
                <strong>{view.title}</strong>
                <span className="muted">{view.subtitle}</span>
                <details className="details">
                  <summary>Show details</summary>
                  <dl>
                    {view.details.map(([k, v]) => <div key={k} className="dl-row"><dt>{k}</dt><dd>{v || '–'}</dd></div>)}
                  </dl>
                </details>
              </div>
              <div className="btn-row">
                {view.actions.map(([label, action, primary, done]) => (
                  <button key={label} type="button" disabled={busy === t.key}
                    className={`btn ${primary ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => run(t.key, action, done)}
                    title={label === 'Notify owner' ? 'In-app notification only (no email or WhatsApp)' : undefined}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <LostReportsPanel />
    </Page>
  );
}
