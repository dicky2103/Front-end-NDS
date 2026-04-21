"use client"

import { useState, useEffect, useCallback } from 'react'
import { getNdsHealth, NdsHealthData } from '@/modules/usecases/overviews/nds-health'

export const useNdsHealth = (autoRefresh: boolean = true, refreshInterval: number = 60000) => {
  const [data, setData] = useState<NdsHealthData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchNdsHealth = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await getNdsHealth()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch NDS health')
      console.error('Error fetching NDS health:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial fetch
    fetchNdsHealth()

    // Auto refresh setup
    if (autoRefresh) {
      const interval = setInterval(fetchNdsHealth, refreshInterval)
      
      return () => clearInterval(interval)
    }
  }, [fetchNdsHealth, autoRefresh, refreshInterval])

  // Extract health score as number for easier use
  const healthScore = data?.data?.health_score 
    ? parseFloat(data.data.health_score.replace('%', '')) 
    : 100

  return {
    data,
    healthScore,
    loading,
    error,
    refetch: fetchNdsHealth,
  }
} 