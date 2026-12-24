export function formatPhoneInput(value: string) {
  let digits = value.replace(/\D/g, '')
  if (value.startsWith('+7') || (digits.length >= 11 && /^[78]/.test(digits))) digits = digits.slice(1)
  if (!digits) return ''
  const code = digits.slice(0, 3)
  const local = [digits.slice(3, 6), digits.slice(6, 8), digits.slice(8, 10)].filter(Boolean).join('-')
  return '+7 (' + code + (local ? ') ' + local : '')
}

export function formatStoredPhone(value: string) {
  const digits = value.replace(/\D/g, '')
  return /^[78]?\d{10}$/.test(digits) ? formatPhoneInput(digits) : value
}
