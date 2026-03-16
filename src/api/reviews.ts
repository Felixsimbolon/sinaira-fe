import apiClient from './client'
import type { CreateReviewPayload, CreateReviewResponse, ReviewContext } from '@/types/review'

export interface ReviewListQueryParams {
  therapistId?: number
  startDate?: string
  endDate?: string
}

export function getReviewContextByToken(token: string) {
  return apiClient.get<ReviewContext>('/api/reviews/context/', {
    params: { token },
  })
}

export function createReview(payload: CreateReviewPayload) {
  return apiClient.post<CreateReviewResponse>('/api/reviews/', payload)
}

export function getReviews(params: ReviewListQueryParams = {}) {
  return apiClient.get('/api/reviews/', { params })
}
