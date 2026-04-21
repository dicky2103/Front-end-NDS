import { get } from '@/common/api'

export interface ErrorRateAllApplicationResponse {
  nds_error_rate: number
  brispot_error_rate: number
  brimo_error_rate: number
}

export interface ErrorRateAllApplicationData {
  data: ErrorRateAllApplicationResponse
  message: string
}

export const getErrorRateAllApplication = async (): Promise<ErrorRateAllApplicationData> => {
  try {
    const response = await get<ErrorRateAllApplicationData>('overview/error-rate-all-application', {
      withAuth: true,
    })
    
    return response.data as ErrorRateAllApplicationData
  } catch (error) {
    console.error('Error fetching error rate all application:', error)
    throw error
  }
} 