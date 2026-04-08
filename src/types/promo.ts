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
}

export interface PromoListParams {
  search?: string
  content_type?: PromoContentType | 'all'
  posting_state?: PromoPostingState | 'all'
}
