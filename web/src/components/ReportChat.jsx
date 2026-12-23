import { useEffect, useRef, useState } from 'react';
import { http } from '../api/http.js';

export default function ReportChat({ id, staff = false, count = 0, children }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [version, setVersion] = useState(0);
  const log = useRef(null);
  const path = `/api/messages/${id}`;

  useEffect(() => {
    if (!open) return;
    let active = true;
    let timer;
    async function refresh() {
      try {
        const rows = await http(path);
        if (active) {
          setMessages(rows);
          setLoadError('');
        }
      } catch (err) {
        if (active) setLoadError(err.message);
      }
      if (active) timer = setTimeout(refresh, 5000);
    }
    refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [open, path, version]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, messages.length]);

  async function send(event) {
    event.preventDefault();
    if (busy || !draft.trim()) return;
    setBusy(true);
    setError('');
    try {
      await http(path, { method: 'POST', body: { text: draft } });
      setDraft('');
      setVersion((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const total = Math.max(count, messages.length);
  if (!staff && !total) return null;
  return (
    <>
      <div className="btn-row report-chat">
        <button type="button" className="btn chat-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
            <path d="M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2Z M8 9h8 M8 13h5" />
          </svg>
          {open ? 'Close chat' : staff ? 'Chat with reporter' : 'Chat with SDC'}
          {total > 0 && <span className="chat-count">{total}</span>}
        </button>
        {children}
      </div>
      {open && <div className="chat-body">
        <div role="log" ref={log} aria-label="Report messages">
          {messages.map((m) => (
            <div key={m.id_pesan} className={m.staff === staff ? 'bubble mine' : 'bubble'}>
              <small>{m.staff ? 'SDC' : 'Student'} · {new Date(m.dibuat_pada).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</small>
              {m.isi}
            </div>
          ))}
        </div>
        {(error || loadError) && <span role="alert" className="field-error">{error || loadError}</span>}
        <form onSubmit={send}>
          <input aria-label="Message" placeholder="Write a message…" maxLength={1000} value={draft}
            disabled={busy} onChange={(e) => setDraft(e.target.value)} />
          <button className="btn btn-primary" disabled={busy || !draft.trim()}>Send</button>
        </form>
      </div>}
    </>
  );
}
