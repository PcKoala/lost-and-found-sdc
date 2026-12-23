import { useEffect } from 'react';
import { PhotoIcon } from './icons.jsx';

// Page title bar + body, as in every mockup screen except Main.
export function Page({ title, gap = 20, children }) {
  useEffect(() => { document.title = `${title} · Lost & Found SDC`; }, [title]);
  return (
    <>
      <div className="page-head"><h1>{title}</h1></div>
      <div className="page-body" style={{ gap }}>{children}</div>
    </>
  );
}

export function Badge({ tone = 'blue', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

// Item photo, or a gray placeholder when there is none.
export function Thumb({ src, alt = '', className }) {
  if (src) return <img src={src} alt={alt} className={className} />;
  return (
    <div className={`${className} thumb-empty`} role="img" aria-label={alt || 'No photo'}>
      <PhotoIcon />
    </div>
  );
}

// A claim's private proof photo (klaim.bukti_foto), fetched from the protected API route with the
// session cookie. Click opens it full size in a new tab. Renders nothing when there is no photo.
export function ProofPhoto({ src, className = 'proof-img' }) {
  if (!src) return null;
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className="proof-link" title="Open proof photo">
      <img src={src} alt="Proof of ownership photo" className={className} loading="lazy" />
    </a>
  );
}

// Shown while a list or page is loading.
export function Loading({ children = 'Loading…' }) {
  return <p className="muted" role="status">{children}</p>;
}

// Shown when data could not be loaded (server down, not allowed, ...).
export function LoadError({ what, error }) {
  return <p className="error-box" role="alert">Could not load {what}. {error?.message}</p>;
}

// Label + control + error message.
export function Field({ id, label, error, span = 1, children }) {
  return (
    <div className={`field${span === 2 ? ' span-2' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}
