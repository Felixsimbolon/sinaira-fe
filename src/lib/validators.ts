export function isValidPhoneDigits(value: string) {
  return /^\d{10,15}$/.test(value.trim())
}
