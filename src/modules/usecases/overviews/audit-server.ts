import { get } from '@/common/api'

export interface AuditServerData {
  timestamp: string
  application: string
  progress: number
  not_audit: number
  total_host: number
  total_host_progress: number
  avg_score: number
  audit_time: string
}

export interface AuditServerResponse {
  data: AuditServerData[]
  message: string
}

// Get audit server data for all applications
export const getAuditServerData = async (): Promise<AuditServerResponse> => {
  try {
    const response = await get<AuditServerResponse>('audit-server', {
      withAuth: true,
    })
    
    return response.data as AuditServerResponse
  } catch (error) {
    console.error('Error fetching audit server data:', error)
    throw error
  }
} 