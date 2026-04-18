import apiClient from './client'
import type { PromoRecommendationListResponse } from '@/types/recommendation'

export function getPromoRecommendations() {
  return apiClient.get<PromoRecommendationListResponse>('/api/recommendations/promos')
}
