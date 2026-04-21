export const paths = {
  home: '/',
  auth: { signIn: '/auth/sign-in', resetPassword: '/auth/reset-password' },
  dashboard: {
    overview: '/dashboard',
    anomaly: '/dashboard/anomaly-detection',
    forecasting: '/dashboard/forecasting',
    rootCauseAnalysis: '/dashboard/root-cause-analysis',
    anomalyNotification: '/dashboard/anomaly-notification',
    userManagement: '/dashboard/users-management',
    overviewAllAplication: '/dashboard/overview-all-aplication',
    auditData: '/dashboard/audit', // New path for Audit Data Insight
    overviewQCashFlow: '/dashboard/overview-qcash-flow',
    detailComponent: '/dashboard/detail-component',
    // distributedTrace: '/dashboard/distributed-trace',
  },
  errors: { notFound: '/errors/not-found' },
} as const
