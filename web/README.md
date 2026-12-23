# Lost & Found SDC: frontend

Vite + React (JavaScript) + React Router. All data comes from the Express API in `../server` (Supabase Postgres), which must be running on http://localhost:3001. The Vite dev server proxies `/api` and `/uploads` to it, so the app and API share one origin (set `VITE_API_URL` to call another host instead). Everything except `/login` needs a logged-in user; see the root README for accounts.

## Run

```
cd web
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

The npm scripts call `node ./node_modules/...` directly because the `&` in the folder name `Lost&Found` breaks npm's Windows command shims. If you rename the folder (e.g. `Lost-Found`), plain `vite` works too.

## Where things are

| Path | What |
|---|---|
| `src/api/` | **The only code that touches data.** Screens import from `src/api/index.js`; each function calls the API through `http.js` (sends the session cookie, reports any 401). `auth.js`: login, logout, who am I, demo accounts. |
| `src/hooks/useApi.js` | Loads an API function in a screen and reloads after any data change. |
| `src/context/AuthContext.jsx` | The session: loads `/api/auth/me` on start, gives `user`, `role`, `login()`, `logout()`. A 401 from the API logs out. |
| `src/components/Guards.jsx` | Route protection: not logged in → `/login`; students and staff are kept to their own pages. |
| `src/components/` | Shared layout (Header, Sidebar, Layout), `ReportForm` (used by Lapor and Temuan), small UI pieces. |
| `src/pages/` | One file per mockup screen. |
| `src/index.css` | All styles, copied from the mockup's inline styles. |

## Routes

| Route | Screen | Role |
|---|---|---|
| `/login` | Login | anyone (logged-in users are sent to their home) |
| `/` | Main | Student |
| `/lapor` | Report lost item | Student |
| `/temuan` | Report found item | Student |
| `/status` | My Status | Student |
| `/barang` | Found Items | Student |
| `/barang/:id` | Item Detail + claim (Klaim) | Student |
| `/hilang` | Lost Items: open lost reports of all students, no reporter data; "I Found This" prefills Report Found | Student |
| `/admin` | Dashboard SDC | Staff |

## Flow and statuses

1. Student reports a found item → `laporan_temuan.status_laporan = menunggu`.
2. Staff **Accept item** → report `diterima`, new `barang` with `status_barang = tersimpan` (shows in Found Items). **Reject** → `ditolak`.
3. A lost report (`dicari`) whose item name shares a word with a stored item (same category) shows as **Match**. **Notify owner** → lost report `cocok`, linked to the item; the student sees "SDC notified you… Submit a claim" in My Status. **This is an in-app notification only: no email or WhatsApp message is sent** (there is no such integration yet; `kontak_wa` only records the student's wish). **Reject** on a match hides it for this browser tab only; it reappears after a refresh (no table for rejected matches, per the ERD).
4. Student submits a claim → `klaim.status_klaim = diperiksa`. The form has a text "Proof of ownership (description)" (required) and an optional "Proof photo" with preview and remove button. Staff see the photo under "Show details" of the claim; the student sees it on their claim in My Status.
5. Staff **Approve claim** → `disetujui`, item `diklaim` (other open claims on it are rejected). **Reject** → `ditolak`.
6. Staff **Mark as collected** (handover row) → `tanggal_serah_terima` set, item `diambil`, linked lost report `selesai`.

The server enforces these transitions (anything else gets a 409 with a clear message) and runs each staff action in one transaction. Approving a claim also puts another student's lost report that was matched to the same item back to `dicari`. A student cannot claim an item they reported finding.

Distinctive features (`barang.deskripsi`) are never returned by the public item endpoints; staff see them under "Show details" to verify claims. A student does see the description they wrote in their own found report.

Photos: jpg, png or webp, max 5 MB, checked on the server by file content, stored in `server/uploads/`. Claim proof photos are the exception: private, in `server/uploads-private/`, loaded from `/api/claims/:id/proof-photo` (staff and the claimant only), never from `/uploads`.
