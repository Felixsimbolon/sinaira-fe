const DATE_PLACEHOLDER = '-'

export function formatSupplyDate(value: string | null | undefined) {
  if (!value) return DATE_PLACEHOLDER

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return DATE_PLACEHOLDER

  return new Intl.DateTimeFormat('id-ID', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date)
}

export function formatSupplyNumber(value: number | null | undefined) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '0'
  return value.toLocaleString('id-ID')
}

export function formatEstimasiHabis(value: string | null | undefined) {
  if (!value) return 'Belum dapat diestimasi'
  return formatSupplyDate(value)
}
