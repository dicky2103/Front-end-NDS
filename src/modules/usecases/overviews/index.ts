import { get } from '@/common/api'
import { ApiResponse, PaginatedResponse } from '@/common/api/type'
import {
  AmountAbuseResponse,
  AnomalyAmountResponse,
  DataSourceAnomalyOverviewResponse,
  HealthScoreResponse,
  ListDropdownResponse,
  // InsightOverviewResponse,
  MetricsOverviewResponse,
  MetricsResponse,
  OverviewForecastErrorRate,
  ServiceOverviewResponse,
  TeamOverviewResponse,
  TopFiveLatestCritical,
  TopServicesResponse,
} from '@/modules/models/overviews'

// const GetCurrentSituation = async (): Promise<ApiResponse<InsightOverviewResponse>> => {
//   const response = await get<InsightOverviewResponse>('overview/insights', {
//     withAuth: true,
//   })

//   return response
// }

// const GetTeamOverview = async () => {
//   const response = await get<TeamOverviewResponse>('overview/teams', {
//     withAuth: true,
//   })

//   return response
// }

// const GetServiceOverview = async () => {
//   const response = await get<ServiceOverviewResponse[]>('overview/services', {
//     withAuth: true,
//   })

//   return response
// }

// const GetMetricsOverview = async () => {
//   const response = await get<MetricsOverviewResponse[]>('overview/metrics', {
//     withAuth: true,
//     version: 'v2'
//   })

//   return response
// }

const GetChartsOverview = async (params?: any) => {
  const response: ApiResponse<MetricsResponse[]> = await get('overview/metrics', {
    withAuth: true,
    queries: params,
    version: 'v2'
  })

  return response
}

const GetDataSourceChartsOverview = async () => {
  const response: ApiResponse<ListDropdownResponse[]> = await get('overview/metrics/list-data-source', {
    withAuth: true,
  })

  return response
}

const GetDataSourceAnomalyOverview = async () => {
  const response: ApiResponse<DataSourceAnomalyOverviewResponse[]> = await get('overview/top-services/list-data-source', {
    withAuth: true,
  });

  return response;
};


const GetPieChartsOverview = async (params?: {
  start_time: string | Date;
  end_time: string | Date;
  type?: string | null;
}) => {
  const response: ApiResponse<any> = await get('overview/piechart', {
    withAuth: true,
    queries: params,
  })

  return response
}

const GetTopServicesOverview = async (params?: {
  start_time: string | Date
  end_time: string | Date
  type?: string | null
}) => {
  const response: ApiResponse<TopServicesResponse> = await get('overview/top-services', {
    withAuth: true,
    queries: params,
    version: 'v2'
  })

  return response
}

const GetAmountAbuseOverview = async (params?: { start_time: string | Date; end_time: string | Date }) => {
  const response: ApiResponse<AmountAbuseResponse> = await get('overview/amount-abuse', {
    withAuth: true,
    queries: params,
  })

  return response
}

const GetHealthScoreOverview = async (params?: { start_time: string | Date; end_time: string | Date }) => {
  const response: ApiResponse<HealthScoreResponse[]> = await get('overview/health-score', {
    withAuth: true,
    queries: params,
  })

  return response
}

const GetBrimoHealthScore = async (params?: { start_time: string | Date; end_time: string | Date }) => {
  const response: ApiResponse<{ health_score: string }> = await get('overview/brimo-health', {
    withAuth: true,
    queries: params,
  });

  return response;
}

const GetDataSourceLatestAnomaly = async (params?: { start_time: string | Date; end_time: string | Date }) => {
  const response: ApiResponse<any> = await get('latest-critical/list-data-source', {
    withAuth: true,
    queries: params,
  });

  return response;
};


const GetLatestCritical = async (params?: {
  start_time: string | Date
  end_time: string | Date
  data_source?: string | null
  severity: number[]
  limit: number
  page: number
  sort_by: string
}) => {
  const response: ApiResponse<PaginatedResponse> = await get('latest-critical', {
    withAuth: true,
    queries: params,
  })

  return response
}

const GetTopFiveCritical = async (params?: { start_time: string | Date; end_time: string | Date }) => {
  const response: ApiResponse<TopFiveLatestCritical[]> = await get('top-five-critical', {
    withAuth: true,
    queries: params,
  })

  return response
}

const GetAmountGraphic = async (params: { start_time: string; end_time: string; service_name: string[] }) => {
  const response: ApiResponse<AnomalyAmountResponse[]> = await get('overview/grafik-amount', {
    withAuth: true,
    queries: params,  // Pass the params object containing start_time, end_time, and service_name
  })

  return response
}

const GetAmountServiceList = async () => {
  const response: ApiResponse<any> = await get('overview/grafik-amount-service-list', {
    withAuth: true, // Assuming authentication is required
  });

  return response;
};

const GetCountForecastErrorRate = async (startTime: string | Date) => {
  const response: ApiResponse<OverviewForecastErrorRate> = await get('overview/error-rate', {
    queries: {
      start_time: startTime
    },
    withAuth: true
  })

  return response
}


export {
  // GetCurrentSituation,
  // GetTeamOverview,
  // GetServiceOverview,
  // GetMetricsOverview,
  GetChartsOverview,
  GetDataSourceChartsOverview,
  GetAmountAbuseOverview,
  GetHealthScoreOverview,
  GetBrimoHealthScore,
  GetDataSourceAnomalyOverview,
  GetPieChartsOverview,
  GetTopServicesOverview,
  GetDataSourceLatestAnomaly,
  GetLatestCritical,
  GetTopFiveCritical,
  GetAmountGraphic,
  GetAmountServiceList,
  GetCountForecastErrorRate
}
