"use client"

import { useState, useEffect, useCallback } from 'react'
import { getOverviewAllApplication, OverviewAllApplicationData } from '@/modules/usecases/overviews/overview-all-application'

export const useOverviewAllApplication = (autoRefresh: boolean = true, refreshInterval: number = 60000) => {
  const [data, setData] = useState<OverviewAllApplicationData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchOverviewAllApplication = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await getOverviewAllApplication()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch overview all application data')
      console.error('Error fetching overview all application data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial fetch
    fetchOverviewAllApplication()

    // Auto refresh setup
    if (autoRefresh) {
      const interval = setInterval(fetchOverviewAllApplication, refreshInterval)
      
      return () => clearInterval(interval)
    }
  }, [fetchOverviewAllApplication, autoRefresh, refreshInterval])

  // Extract applications for easier use
  const applications = data?.data?.applications || []

  return {
    data,
    applications,
    loading,
    error,
    refetch: fetchOverviewAllApplication,
  }
} 