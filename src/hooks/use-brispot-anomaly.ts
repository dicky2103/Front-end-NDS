"use client"

import { useState, useEffect, useCallback } from 'react'
import { getBrispotAnomaly, BrispotAnomalyData } from '@/modules/usecases/overviews/anomaly-all-application'

export const useBrispotAnomaly = (autoRefresh: boolean = true, refreshInterval: number = 60000) => {
  const [data, setData] = useState<BrispotAnomalyData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchBrispotAnomaly = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await getBrispotAnomaly()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch BRISPOT anomaly count')
      console.error('Error fetching BRISPOT anomaly count:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial fetch
    fetchBrispotAnomaly()

    // Auto refresh setup
    if (autoRefresh) {
      const interval = setInterval(fetchBrispotAnomaly, refreshInterval)
      
      return () => clearInterval(interval)
    }
  }, [fetchBrispotAnomaly, autoRefresh, refreshInterval])

  // Extract anomaly count for easier use
  const anomalyCount = data?.data?.highlighted_anomaly || 0

  return {
    data,
    anomalyCount,
    loading,
    error,
    refetch: fetchBrispotAnomaly,
  }
} 