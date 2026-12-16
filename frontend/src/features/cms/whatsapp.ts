/**
 * A link that opens a WhatsApp chat with this number. WhatsApp needs the country code, so a plain
 * 10-digit Indian mobile number gets 91.
 */
export function whatsappUrl(number: string, message = ''): string {
  const digits = number.replace(/\D/g, '').replace(/^0+/, '')
  const full = /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : digits
  const text = message.trim()
  return `https://wa.me/${full}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}
