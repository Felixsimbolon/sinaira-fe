export function extractApiErrorMessage(error: any, fallback = 'Terjadi kesalahan.') {
  const apiError = error?.response?.data

  if (typeof apiError === 'string') return apiError
  if (typeof apiError?.detail === 'string') return apiError.detail
  if (typeof apiError?.error === 'string') return apiError.error
  if (typeof error?.message === 'string' && error.message) return error.message

  if (apiError && typeof apiError === 'object') {
    const firstKey = Object.keys(apiError)[0]
    if (firstKey) {
      const firstValue = apiError[firstKey]
      if (Array.isArray(firstValue) && typeof firstValue[0] === 'string') {
        return firstValue[0]
      }
      if (typeof firstValue === 'string') {
        return firstValue
      }
    }
  }

  return fallback
}
