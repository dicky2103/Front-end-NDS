"use client"

import { useState, useEffect, useCallback } from 'react'
import { getErrorRateAllApplication, ErrorRateAllApplicationData } from '@/modules/usecases/overviews/error-rate-all-application'

export const useErrorRateAllApplication = (autoRefresh: boolean = true, refreshInterval: number = 60000) => {
  const [data, setData] = useState<ErrorRateAllApplicationData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchErrorRateAllApplication = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await getErrorRateAllApplication()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch error rate all application')
      console.error('Error fetching error rate all application:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial fetch
    fetchErrorRateAllApplication()

    // Auto refresh setup
    if (autoRefresh) {
      const interval = setInterval(fetchErrorRateAllApplication, refreshInterval)
      
      return () => clearInterval(interval)
    }
  }, [fetchErrorRateAllApplication, autoRefresh, refreshInterval])

  // Extract error rates for easier use
  const ndsErrorRate = data?.data?.nds_error_rate || 0
  const brispotErrorRate = data?.data?.brispot_error_rate || 0
  const brimoErrorRate = data?.data?.brimo_error_rate || 0

  return {
    data,
    ndsErrorRate,
    brispotErrorRate,
    brimoErrorRate,
    loading,
    error,
    refetch: fetchErrorRateAllApplication,
  }
} 