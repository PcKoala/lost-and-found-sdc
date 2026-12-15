import { useNavigate } from 'react-router-dom';
import { Badge, Thumb } from './ui.jsx';
import { PinIcon } from './icons.jsx';
import { formatDate } from '../utils/date.js';

// One open lost report on the Lost Items grid. Contains no data about the reporter.
export default function LostCard({ report }) {
  const navigate = useNavigate();
  // Opens Report Found with the name and category filled in. Nothing is linked or sent:
  // SDC verifies the found report as usual and contacts the owner.
  const foundThis = () => navigate('/temuan', {
    state: { prefill: { nama_barang: report.nama_barang, id_kategori: String(report.id_kategori) } },
  });

  return (
    <article className="card item-card">
      <Thumb src={report.foto} alt={report.nama_barang} className="item-photo" />
      <div className="item-body">
        <div className="item-info">
          <h2 className="item-name" title={report.nama_barang}>{report.nama_barang}</h2>
          <div className="lost-chips">
            <span className="item-chip">{report.nama_kategori}</span>
            {report.mine && <Badge tone="orange">Your report</Badge>}
          </div>
          {report.lokasi_kehilangan && (
            <span className="item-loc"><PinIcon /><span>Lost at {report.lokasi_kehilangan}</span></span>
          )}
          {report.tanggal_kehilangan && <span className="item-date">{formatDate(report.tanggal_kehilangan)}</span>}
          {report.deskripsi && <p className="lost-desc" title={report.deskripsi}>{report.deskripsi}</p>}
        </div>
        {report.mine ? (
          <span className="lost-own">You reported this item</span>
        ) : (
          <button type="button" className="btn btn-primary item-btn" onClick={foundThis}
            aria-label={`I found this: ${report.nama_barang}`}>
            I Found This
          </button>
        )}
      </div>
    </article>
  );
}
