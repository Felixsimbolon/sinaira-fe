export function mapSupplyTrackerError(status?: number) {
  if (status === 401) {
    return 'Sesi Anda habis atau token tidak valid. Silakan login kembali.'
  }

  if (status === 403) {
    return 'Role Anda tidak berwenang untuk mengakses Supply Usage Tracker.'
  }

  return 'Gagal memuat data supply tracker. Silakan coba lagi.'
}
