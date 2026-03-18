export interface Therapist {
  id: number
  username: string
  name: string
  email: string
  no_hp?: string
  kelurahan?: string
  kecamatan?: string
  kota?: string
  alamat?: string
  address?: string
  latitude?: number | string | null
  longitude?: number | string | null
  license_number: string
  specialization: string
  years_experience: number
  consultation_rate: number
  is_active: boolean
  bio: string
  created_at?: string
  updated_at?: string
}

