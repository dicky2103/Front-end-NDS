import { useState, useEffect, useCallback } from 'react'
import { getBrispotHealth, BrispotHealthData } from '@/modules/usecases/overviews/brispot-health'

export const useBrispotHealth = (autoRefresh: boolean = true, refreshInterval: number = 60000) => {
  const [data, setData] = useState<BrispotHealthData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchBrispotHealth = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await getBrispotHealth()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch BRISPOT health')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchBrispotHealth()
    if (autoRefresh) {
      const interval = setInterval(fetchBrispotHealth, refreshInterval)
      return () => clearInterval(interval)
    }
  }, [fetchBrispotHealth, autoRefresh, refreshInterval])

  // Extract health score as number for easier use
  const healthScore = data?.data?.health_score 
    ? parseFloat(data.data.health_score.replace('%', '')) 
    : 100

  return { data, healthScore, loading, error, refetch: fetchBrispotHealth }
} 