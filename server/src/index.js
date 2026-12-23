import express from 'express';
import messages from './routes/messages.js';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { query } from './db.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import studentRoutes from './routes/student.js';
import adminRoutes from './routes/admin.js';
import claimFileRoutes from './routes/claims.js';
import { UPLOAD_DIR } from './uploads.js';

const app = express();
const { port: PORT, frontendOrigin: FRONTEND_ORIGIN } = config;

app.disable('x-powered-by');
// The frontend origin only; credentials so the browser may send the session cookie.
app.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));

// Requests that change data must not come from another site's page (CSRF). SameSite=Lax already
// keeps the cookie off cross-site POSTs; this also covers other sites on localhost.
app.use('/api', (req, _res, next) => {
  const origin = req.get('origin');
  if (req.method !== 'GET' && req.method !== 'HEAD' && origin && origin !== FRONTEND_ORIGIN) {
    return next(Object.assign(new Error('Cross-site request blocked.'), { status: 403 }));
  }
  next();
});

app.get('/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ ok: true, db: 'up' });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(503).json({ ok: false, db: 'down' });
  }
});

// Public photos (reports, items). Claim proof photos are NOT here: they are in server/uploads-private/
// and only served by /api/claims/:id/proof-photo after a session check.
// nosniff: browsers must not guess another type than the one we checked.
app.use('/uploads', express.static(UPLOAD_DIR, {
  index: false, dotfiles: 'deny', fallthrough: false, maxAge: '7d',
  setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
}));

app.use('/api/auth', authRoutes);
app.use('/api/messages', messages);
app.use('/api', publicRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/claims', claimFileRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// HttpError -> its status and message. Anything else is logged and hidden from the client.
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON.' });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message, fields: err.fields });
  // Postgres unique_violation on foto_barang (id_barang, nama_file). Uploads get a random UUID name,
  // so this only fires if the same stored file is linked to one item twice.
  if (err.code === '23505' && err.constraint === 'foto_barang_id_barang_nama_file_key') {
    return res.status(409).json({ error: 'This item already has this photo.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT} (CORS: ${FRONTEND_ORIGIN})`);
});
