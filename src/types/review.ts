export interface ReviewContext {
  booking_id: string
  nama: string
  no_hp: string
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
  tgl_treatment: string
  jam_treatment: string
  perawatan_pilihan: string
  therapist_name: string
  therapist_username: string
  has_review: boolean
  existing_review: ReviewItem | null
}

export interface ReviewItem {
  id: number
  booking: number
  booking_id: string
  therapist: number
  therapist_name: string
  customer: number | null
  customer_name: string
  customer_phone: string
  rating: number
  comment: string
  created_at: string
  updated_at: string
}

export interface CreateReviewPayload {
  booking_id: string
  review_token: string
  rating: number
  comment?: string
}

export interface CreateReviewResponse {
  message: string
  data: ReviewItem
}
