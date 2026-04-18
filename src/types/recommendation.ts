export type RecommendedContentType = 'promo' | 'event'

export interface RecommendedPromoItem {
  id: number
  title: string
  deskripsi: string
  contentType?: RecommendedContentType
}

export type RecommendationType = 'personalized' | 'fallback'

export interface PromoRecommendationItem {
  customerId: string
  namaCustomer: string
  nomorTelepon: string
  totalBooking: number
  layananFavorit: string[]
  rekomendasiPromo: RecommendedPromoItem[]
  rekomendasiType?: RecommendationType
}

export interface PromoRecommendationListResponse {
  count: number
  results: PromoRecommendationItem[]
}
