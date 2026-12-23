// Database status codes -> English labels and badge colors for the UI.

export function lostStatus(report) {
  switch (report.status_laporan) {
    case 'cocok':
      if (!report.id_barang) return { label: 'Found', tone: 'blue', text: 'SDC found your item. Visit SDC with proof of ownership.' };
      return { label: 'Found', tone: 'blue', text: 'SDC notified you: a matching item is stored at SDC.', link: `/barang/${report.id_barang}`, linkText: 'Submit a claim' };
    case 'selesai': return { label: 'Completed', tone: 'green', text: 'Item returned to you' };
    default: return { label: 'Searching', tone: 'orange', text: 'SDC is looking for your item' };
  }
}

export function foundStatus(report) {
  switch (report.status_laporan) {
    case 'diterima': return { label: 'Accepted', tone: 'green', text: 'Found report, item is stored at SDC. Thank you!' };
    case 'ditolak': return { label: 'Rejected', tone: 'red', text: 'Found report, not accepted by SDC' };
    default: return {
      label: 'Waiting', tone: 'orange',
      text: report.diserahkan_ke_sdc
        ? 'Found report, waiting for SDC to accept'
        : 'Found report, please bring the item to SDC',
    };
  }
}

export function claimStatus(claim) {
  if (claim.status_klaim === 'disetujui' && claim.tanggal_serah_terima) {
    return { label: 'Completed', tone: 'green', text: 'Collected at SDC' };
  }
  switch (claim.status_klaim) {
    case 'disetujui': return { label: 'Approved', tone: 'green', text: 'Claim approved, collect the item at SDC' };
    case 'ditolak': return { label: 'Rejected', tone: 'red', text: 'Claim was rejected. Contact SDC if you think this is a mistake.' };
    default: return { label: 'Under Review', tone: 'blue', text: 'Claim is being reviewed by staff' };
  }
}

export function itemStatus(status_barang) {
  switch (status_barang) {
    case 'diklaim': return { label: 'Claimed', tone: 'orange' };
    case 'diambil': return { label: 'Collected', tone: 'green' };
    default: return { label: 'Stored at SDC', tone: 'blue' };
  }
}
