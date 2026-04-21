"use client"

import { useState, useEffect, useCallback } from 'react'
import { getAuditServerData, AuditServerData } from '@/modules/usecases/overviews/audit-server'

export const useAuditServer = (autoRefresh: boolean = true, refreshInterval: number = 60000) => {
  const [data, setData] = useState<AuditServerData[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAuditServerData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const result = await getAuditServerData()
      setData(result.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch audit server data')
      console.error('Error fetching audit server data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial fetch
    fetchAuditServerData()

    // Auto refresh setup
    if (autoRefresh) {
      const interval = setInterval(fetchAuditServerData, refreshInterval)
      
      return () => clearInterval(interval)
    }
  }, [fetchAuditServerData, autoRefresh, refreshInterval])

  // Get audit data for specific application from all data
  const getAuditDataForApp = useCallback((appName: string): AuditServerData | null => {
    if (data.length === 0) return null
    return data.find(item => item.application === appName) || null
  }, [data])

  return {
    data,
    loading,
    error,
    refetch: fetchAuditServerData,
    getAuditDataForApp,
  }
} 