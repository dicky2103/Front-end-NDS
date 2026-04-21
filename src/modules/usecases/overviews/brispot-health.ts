import { get } from '@/common/api'

export interface BrispotHealthResponse {
  health_score: string
}

export interface BrispotHealthData {
  data: BrispotHealthResponse
  message: string
}

export const getBrispotHealth = async (): Promise<BrispotHealthData> => {
  try {
    const response = await get<BrispotHealthData>('overview/brispot-health', {
      withAuth: true,
    })
    
    return response.data as BrispotHealthData
  } catch (error) {
    console.error('Error fetching BRISPOT health:', error)
    throw error
  }
} 