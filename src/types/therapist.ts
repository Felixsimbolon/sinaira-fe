export interface Therapist {
  id: number
  username: string
  name: string
  email: string
  license_number: string
  specialization: string
  address: string
  years_experience: number
  consultation_rate: number
  is_active: boolean
  bio: string
  created_at?: string
  updated_at?: string
}

