import { get } from '@/common/api'

export interface ResponseTimeAllApplicationResponse {
  nds_response_time: number
  brispot_response_time: number
  brimo_response_time: number
}

export interface ResponseTimeAllApplicationData {
  data: ResponseTimeAllApplicationResponse
  message: string
}

export const getResponseTimeAllApplication = async (): Promise<ResponseTimeAllApplicationData> => {
  try {
    const response = await get<ResponseTimeAllApplicationData>('overview/response-time-all-application', {
      withAuth: true,
    })
    
    return response.data as ResponseTimeAllApplicationData
  } catch (error) {
    console.error('Error fetching response time all application:', error)
    throw error
  }
} 