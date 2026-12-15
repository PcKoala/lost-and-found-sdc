import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getCategories, getLostItems } from '../api';
import { useApi } from '../hooks/useApi.js';
import { LoadError, Loading, Page } from '../components/ui.jsx';
import { SearchIcon } from '../components/icons.jsx';
import LostCard from '../components/LostCard.jsx';

// Lost Items: what other students are still looking for (status "dicari" only).
export default function Hilang() {
  const [q, setQ] = useState('');
  const [kategori, setKategori] = useState('');
  const [search, setSearch] = useState(''); // q after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => setSearch(q), 250);
    return () => clearTimeout(t);
  }, [q]);
  const { data: categories } = useApi(getCategories);
  const { data: reports, loading, error } = useApi(() => getLostItems({ q: search, id_kategori: kategori }), [search, kategori]);

  const filtered = q !== '' || kategori !== '';
  const count = reports?.length ?? 0;
  const reset = () => { setQ(''); setKategori(''); };

  return (
    <Page title="Lost Items" gap={24}>
      <p className="lead">Items students are still looking for</p>
      <p className="notice">Found one of these? Report it as a found item and SDC will contact the owner.</p>
      <div className="card filter-bar" role="search">
        <div className="field filter-search">
          <label htmlFor="cari-hilang">Search item</label>
          <div className="search-wrap">
            <SearchIcon />
            <input id="cari-hilang" type="search" className="input" placeholder="Type item name" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="field filter-cat">
          <label htmlFor="kat-hilang">Category</label>
          <select id="kat-hilang" className="input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
            <option value="">All categories</option>
            {categories?.map((c) => <option key={c.id_kategori} value={c.id_kategori}>{c.nama_kategori}</option>)}
          </select>
        </div>
        <div className="filter-meta">
          <button type="button" className="link-btn" onClick={reset} disabled={!filtered}>Reset</button>
          {!loading && !error && <span className="result-count" aria-live="polite">{count} {count === 1 ? 'item' : 'items'} found</span>}
        </div>
      </div>

      {loading && !reports && <Loading>Loading lost items…</Loading>}
      {error && <LoadError what="lost items" error={error} />}
      {loading || error ? null : count === 0 ? (
        <div className="empty-state">
          <img src="/assets/mascot.png" alt="" className="empty-mascot" />
          <p>{filtered ? 'No lost items match your search' : 'Nobody is looking for anything right now'}</p>
          <Link to="/temuan">Report a found item</Link>
        </div>
      ) : (
        <div className="item-grid">
          {reports?.map((r) => <LostCard key={r.id_laporan_hilang} report={r} />)}
        </div>
      )}
    </Page>
  );
}
