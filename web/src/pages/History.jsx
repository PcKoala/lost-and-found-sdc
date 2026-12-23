import { getHistory } from '../api/reports.js';
import { useApi } from '../hooks/useApi.js';
import { formatDate } from '../utils/date.js';
import { itemStatus, lostStatus } from '../utils/status.js';
import { Badge, LoadError, Loading, Page, Thumb } from '../components/ui.jsx';

export default function History() {
  const { data, loading, error } = useApi(getHistory);
  return (
    <Page title="History">
      <p className="lead">Lost reports and verified found items from all students, newest first.</p>
      {loading && <Loading />}
      {error && <LoadError what="item history" error={error} />}
      {data?.length === 0 && <p className="muted">No lost or found items yet.</p>}
      {data?.map(item => {
        const lost = item.type === 'Lost';
        const status = lost ? lostStatus({ status_laporan: item.status }) : itemStatus(item.status);
        return (
          <div className="card status-row" key={item.type + item.id}>
            <Thumb className="thumb" src={item.foto} />
            <div className="row-text">
              <strong>{item.nama_barang}</strong>
              <span className="muted">{[item.lokasi, formatDate(item.tanggal || item.dibuat_pada)].filter(Boolean).join(' · ')}</span>
            </div>
            <Badge tone={lost ? 'orange' : 'blue'}>{item.type}</Badge>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
        );
      })}
    </Page>
  );
}
