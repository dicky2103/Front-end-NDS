import { get } from '@/common/api'

export interface NdsHealthResponse {
  health_score: string
}

export interface NdsHealthData {
  data: NdsHealthResponse
  message: string
}

export const getNdsHealth = async (): Promise<NdsHealthData> => {
  try {
    const response = await get<NdsHealthData>('overview/nds-health', {
      withAuth: true,
    })
    
    return response.data as NdsHealthData
  } catch (error) {
    console.error('Error fetching NDS health:', error)
    throw error
  }
} 