export type PromoContentType = 'promo' | 'event'
export type PromoPostingState = 'draft' | 'published' | 'archived'
export type PromoComputedStatus = 'scheduled' | 'active' | 'expired'
export type PromoAvailabilityStatus = 'available' | 'coming_soon' | 'closed'
export type PromoCtaType = 'use' | 'register' | 'claim' | 'custom'

export interface PromoPeriod {
  start_date: string | null
  end_date: string | null
}

export interface Promo {
  id: number
  title: string
  description: string
  image: string | null
  external_link: string | null
  content_type: PromoContentType
  posting_state: PromoPostingState
  start_date: string | null
  end_date: string | null
  period?: PromoPeriod | null
  computed_status: PromoComputedStatus
  cta_enabled: boolean
  cta_label: string
  availability_status: PromoAvailabilityStatus
  // Condition fields
  min_total_price?: number | null
  applicable_service_ids?: string[]
  // Benefit fields
  benefit_type?: 'free_service' | 'discount_nominal' | 'discount_percent' | null
  benefit_free_service_id?: string | null
  benefit_discount_amount?: number | null
  benefit_discount_percent?: number | null
  // Visibility
  show_in_booking?: boolean
  created_at?: string
  updated_at?: string
}

export interface PromoCreatePayload {
  title: string
  description: string
  image?: string | null
  external_link?: string | null
  start_date?: string | null
  end_date?: string | null
  content_type?: PromoContentType
  posting_state?: PromoPostingState
  cta_type?: PromoCtaType
  cta_text?: string | null
  // Condition fields (for promos)
  min_total_price?: number | null
  applicable_service_ids?: string[]
  // Benefit fields (for promos)
  benefit_type?: 'free_service' | 'discount_nominal' | 'discount_percent' | null
  benefit_free_service_id?: string | null
  benefit_discount_amount?: number | null
  benefit_discount_percent?: number | null
  // Visibility
  show_in_booking?: boolean
}

export interface PromoListParams {
  search?: string
  content_type?: PromoContentType | 'all'
  posting_state?: PromoPostingState | 'all'
}
