import { get } from '@/common/api'

export interface Alert {
  title: string
  desc: string
  time: string
  type: string
}

export interface ApplicationOverview {
  name: string
  health: number
  icon: string
  anomalies: number
  errorRate: number
  responseTime: number
  alerts: Alert[]
  auditServer?: {
    successRate: number
    complianceScore: number
    serverCount: number
    totalServers: number
    firstTimeAudit?: string
    relativeTime: string
  }
}

export interface OverviewAllApplicationResponse {
  applications: ApplicationOverview[]
}

export interface OverviewAllApplicationData {
  data: OverviewAllApplicationResponse
  message: string
}

export const getOverviewAllApplication = async (timeRange?: { from: number; to: number }): Promise<OverviewAllApplicationData> => {
  try {
    const queries: Record<string, any> = {}
    
    // Add time range parameters if provided
    if (timeRange) {
      queries.from = timeRange.from
      queries.to = timeRange.to
    }
    
    const response = await get<OverviewAllApplicationData>('overview/overview-all-application', {
      withAuth: true,
      queries
    })
    
    return response.data as OverviewAllApplicationData
  } catch (error) {
    console.error('Error fetching overview all application data:', error)
    throw error
  }
} 