import type { PromoRecommendationItem, RecommendedPromoItem } from '@/types/recommendation'

/** Strip non-digits so arbitrary +/space/dash input becomes a wa.me-compatible number. */
export function normalizeWhatsappNumber(raw: string): string {
  const digits = (raw ?? '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`
  }
  return digits
}

export function buildPromoRecommendationMessage(
  customer: PromoRecommendationItem,
  promos: RecommendedPromoItem[] = customer.rekomendasiPromo,
): string {
  const firstName = customer.namaCustomer?.trim().split(/\s+/)[0] || 'Kak'
  const favorit = customer.layananFavorit.length
    ? customer.layananFavorit.join(', ')
    : 'layanan favorit Anda'
  const isPersonalized = customer.rekomendasiType !== 'fallback'

  const lines: string[] = [
    `Halo ${firstName}, terima kasih sudah setia mempercayakan perawatan ke Sènaira Home Spa. 🌿`,
    '',
  ]

  if (promos.length) {
    if (isPersonalized) {
      lines.push(
        `Karena ${firstName} sering memesan ${favorit}, kami punya penawaran spesial yang mungkin cocok:`,
      )
    } else {
      lines.push(
        `Sebagai apresiasi pelanggan setia, ini beberapa event & promo yang sedang berjalan:`,
      )
    }
    lines.push('')
    promos.forEach((promo, index) => {
      lines.push(`${index + 1}. ${promo.title}`)
      if (promo.deskripsi) {
        lines.push(`   ${promo.deskripsi}`)
      }
    })
  } else {
    lines.push(
      `Sebagai apresiasi karena ${firstName} sudah beberapa kali treatment, kami akan update ketika ada promo atau event baru ya.`,
    )
  }

  lines.push('')
  lines.push('Balas pesan ini kalau mau info lebih lanjut atau langsung booking ya 😊')
  lines.push('')
  lines.push('#SènairaHomeSpa🍃')

  return lines.join('\n')
}

export function buildPromoRecommendationWhatsappUrl(
  customer: PromoRecommendationItem,
  promos: RecommendedPromoItem[] = customer.rekomendasiPromo,
): string {
  const waNumber = normalizeWhatsappNumber(customer.nomorTelepon)
  const text = encodeURIComponent(buildPromoRecommendationMessage(customer, promos))
  return waNumber ? `https://wa.me/${waNumber}?text=${text}` : `https://wa.me/?text=${text}`
}
