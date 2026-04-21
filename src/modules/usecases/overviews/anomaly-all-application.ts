import { get } from '@/common/api'

// NDS Anomaly
export interface NdsAnomalyResponse {
  highlighted_anomaly: number
}

export interface NdsAnomalyData {
  data: NdsAnomalyResponse
  message: string
}

export const getNdsAnomaly = async (): Promise<NdsAnomalyData> => {
  try {
    const response = await get<NdsAnomalyData>('overview/nds-anomaly', {
      withAuth: true,
    })
    
    return response.data as NdsAnomalyData
  } catch (error) {
    console.error('Error fetching NDS anomaly count:', error)
    throw error
  }
}

// BRISPOT Anomaly
export interface BrispotAnomalyResponse {
  highlighted_anomaly: number
}

export interface BrispotAnomalyData {
  data: BrispotAnomalyResponse
  message: string
}

export const getBrispotAnomaly = async (): Promise<BrispotAnomalyData> => {
  try {
    const response = await get<BrispotAnomalyData>('overview/brispot-anomaly', {
      withAuth: true,
    })
    
    return response.data as BrispotAnomalyData
  } catch (error) {
    console.error('Error fetching BRISPOT anomaly count:', error)
    throw error
  }
} 