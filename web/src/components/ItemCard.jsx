import { Link } from 'react-router-dom';
import { Thumb } from './ui.jsx';
import { PinIcon } from './icons.jsx';
import { formatDate } from '../utils/date.js';

// One public found item on the Found Items grid.
export default function ItemCard({ item }) {
  return (
    <article className="card item-card">
      <Thumb src={item.foto} alt={item.nama_barang} className="item-photo" />
      <div className="item-body">
        <div className="item-info">
          <h2 className="item-name" title={item.nama_barang}>{item.nama_barang}</h2>
          <span className="item-chip">{item.nama_kategori}</span>
          {item.lokasi_ditemukan && (
            <span className="item-loc"><PinIcon /><span>Found at {item.lokasi_ditemukan}</span></span>
          )}
          {item.tanggal_ditemukan && <span className="item-date">{formatDate(item.tanggal_ditemukan)}</span>}
        </div>
        <Link to={`/barang/${item.id_barang}`} className="btn btn-primary item-btn" aria-label={`View detail: ${item.nama_barang}`}>
          View Detail
        </Link>
      </div>
    </article>
  );
}
