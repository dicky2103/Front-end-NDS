"use client"

import { useState, useEffect, useCallback } from 'react'
import { getResponseTimeAllApplication, ResponseTimeAllApplicationData } from '@/modules/usecases/overviews/response-time-all-application'

export const useResponseTimeAllApplication = (autoRefresh: boolean = true, refreshInterval: number = 60000) => {
  const [data, setData] = useState<ResponseTimeAllApplicationData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchResponseTimeAllApplication = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await getResponseTimeAllApplication()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch response time all application')
      console.error('Error fetching response time all application:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial fetch
    fetchResponseTimeAllApplication()

    // Auto refresh setup
    if (autoRefresh) {
      const interval = setInterval(fetchResponseTimeAllApplication, refreshInterval)
      
      return () => clearInterval(interval)
    }
  }, [fetchResponseTimeAllApplication, autoRefresh, refreshInterval])

  // Extract response times for easier use
  const ndsResponseTime = data?.data?.nds_response_time || 0
  const brispotResponseTime = data?.data?.brispot_response_time || 0
  const brimoResponseTime = data?.data?.brimo_response_time || 0

  return {
    data,
    ndsResponseTime,
    brispotResponseTime,
    brimoResponseTime,
    loading,
    error,
    refetch: fetchResponseTimeAllApplication,
  }
} 