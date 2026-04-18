import apiClient from './client'
import type { MembershipStatusResponse } from '@/types/membership'

export async function getMembershipStatus(phoneNumber: string) {
  const response = await apiClient.get<MembershipStatusResponse>('/api/membership/check', {
    params: { phoneNumber },
  })

  return response.data
}
