export function formatChangeValue(value: string | null) {
  if (value === null || value === '') return '-'
  return value
}

export function formatChangeDateTime(value: string) {
  if (!value) return '-'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
