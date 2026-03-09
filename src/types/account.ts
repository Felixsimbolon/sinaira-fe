export interface Account {
  id: number
  name: string
  username: string
  email: string
  role: 'OWNER' | 'SUPERVISOR' | 'ADMIN' | 'THERAPIST'
  is_active: boolean
}

export const ROLE_LABELS: Record<Account['role'], string> = {
  OWNER: 'Owner',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Admin',
  THERAPIST: 'Therapist',
}
