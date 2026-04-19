import apiClient from './client'
import type {
  MembershipAdminSummaryResponse,
  MembershipStatusResponse,
} from '@/types/membership'

export interface MembershipAdminSummaryParams {
  search?: string
  min_booking?: number
  ordering?: 'totalBooking' | '-totalBooking' | 'totalPembayaran' | '-totalPembayaran'
}

export async function getMembershipStatus(phoneNumber: string) {
  const response = await apiClient.get<MembershipStatusResponse>('/api/membership/check', {
    params: { phoneNumber },
  })

  return response.data
}

export function getMembershipAdminSummary(params: MembershipAdminSummaryParams = {}) {
  return apiClient.get<MembershipAdminSummaryResponse>('/api/membership/admin', { params })
}

export function exportMembershipAdminSummary(params: MembershipAdminSummaryParams = {}) {
  return apiClient.get<Blob>('/api/membership/admin/export', {
    params,
    responseType: 'blob',
  })
}
