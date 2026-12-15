import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getCategories, getFoundItems } from '../api';
import { useApi } from '../hooks/useApi.js';
import { LoadError, Loading, Page } from '../components/ui.jsx';
import { SearchIcon } from '../components/icons.jsx';
import ItemCard from '../components/ItemCard.jsx';

export default function Barang() {
  const [q, setQ] = useState('');
  const [kategori, setKategori] = useState('');
  const [search, setSearch] = useState(''); // q after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => setSearch(q), 250);
    return () => clearTimeout(t);
  }, [q]);
  const { data: categories } = useApi(getCategories);
  const { data: items, loading, error } = useApi(() => getFoundItems({ q: search, id_kategori: kategori }), [search, kategori]);

  const filtered = q !== '' || kategori !== '';
  const count = items?.length ?? 0;
  const reset = () => { setQ(''); setKategori(''); };

  return (
    <Page title="Found Items" gap={24}>
      <p className="lead">Items currently stored at SDC</p>

      <div className="card filter-bar" role="search">
        <div className="field filter-search">
          <label htmlFor="cari">Search item</label>
          <div className="search-wrap">
            <SearchIcon />
            <input id="cari" type="search" className="input" placeholder="Type item name" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="field filter-cat">
          <label htmlFor="kat">Category</label>
          <select id="kat" className="input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
            <option value="">All categories</option>
            {categories?.map((c) => <option key={c.id_kategori} value={c.id_kategori}>{c.nama_kategori}</option>)}
          </select>
        </div>
        <div className="filter-meta">
          <button type="button" className="link-btn" onClick={reset} disabled={!filtered}>Reset</button>
          {!loading && !error && <span className="result-count" aria-live="polite">{count} {count === 1 ? 'item' : 'items'} found</span>}
        </div>
      </div>

      {loading && !items && <Loading>Loading items…</Loading>}
      {error && <LoadError what="found items" error={error} />}
      {loading || error ? null : count === 0 ? (
        <div className="empty-state">
          <img src="/assets/mascot.png" alt="" className="empty-mascot" />
          <p>No items match your search</p>
          <Link to="/lapor">Report a lost item</Link>
        </div>
      ) : (
        <div className="item-grid">
          {items?.map((item) => <ItemCard key={item.id_barang} item={item} />)}
        </div>
      )}
    </Page>
  );
}
