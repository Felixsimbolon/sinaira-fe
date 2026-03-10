export interface Therapist {
  id: number
  name: string
  email: string
  license_number: string

  // Optional fields used by the UI only for now
  specialization?: string
  years_experience?: number
  consultation_rate?: number
  is_active?: boolean
  bio?: string
}

