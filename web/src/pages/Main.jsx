import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Main() {
  useEffect(() => { document.title = 'Home · Lost & Found SDC'; }, []);
  return (
    <section className="hero">
      <div className="hero-inner">
        <div className="hero-text">
          <h1>Lost something on campus?<br />Find it through SDC.</h1>
          <p>Report your lost or found item, then track it until it is back with its owner.</p>
          <div className="hero-actions">
            <Link to="/lapor" className="btn btn-primary btn-lg">REPORT LOST ITEM</Link>
            <Link to="/temuan" className="btn btn-outline btn-lg">REPORT FOUND ITEM</Link>
          </div>
          <Link to="/barang" className="hero-link">View found items &#8250;</Link>
        </div>
        <img src="/assets/mascot.png" alt="Confused robot mascot" className="mascot" />
      </div>
    </section>
  );
}
