// Every status change the app allows. Anything not listed is rejected with 409.
import { HttpError } from './http.js';

const ALLOWED = {
  // Found report (laporan_temuan.status_laporan)
  found_report: {
    menunggu: ['diterima', 'ditolak'],
  },
  // Item (barang.status_barang)
  item: {
    tersimpan: ['diklaim'], // a claim is approved
    diklaim: ['diambil'],   // the owner collected it
  },
  // Lost report (laporan_kehilangan.status_laporan)
  lost_report: {
    dicari: ['cocok'],             // staff matched it with an item (owner notified in-app)
    cocok: ['selesai', 'dicari'],  // owner collected it / the item went to another claimant
  },
  // Claim (klaim.status_klaim)
  claim: {
    diperiksa: ['disetujui', 'ditolak'],
  },
};

const LABEL = { found_report: 'found report', item: 'item', lost_report: 'lost report', claim: 'claim' };

export function canMove(kind, from, to) {
  return (ALLOWED[kind][from] ?? []).includes(to);
}

export function assertMove(kind, from, to) {
  if (!canMove(kind, from, to)) {
    throw new HttpError(409, `Cannot change this ${LABEL[kind]} from "${from}" to "${to}".`);
  }
}
