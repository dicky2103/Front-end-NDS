"use client"

import { useState, useEffect, useCallback } from 'react'
import { getOverviewAllApplication, OverviewAllApplicationData } from '@/modules/usecases/overviews/overview-all-application'

// export const useOverviewAllApplicationRoundTime = (autoRefresh: boolean = true) => {
    export const useOverviewAllApplicationRoundTime = (
        autoRefresh: boolean = true, 
        intervalSeconds: number = 60 //digunakan untuk auto refresh di halaman overview all application
      ) => {
  const [data, setData] = useState<OverviewAllApplicationData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [nextRefreshTime, setNextRefreshTime] = useState<string>('')
  const [lastTimeRange, setLastTimeRange] = useState<{ from: number; to: number } | null>(null)

  const fetchOverviewAllApplication = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Calculate time range for round time (current minute)
      const now = new Date()
      const currentMinute = new Date(now)
      currentMinute.setSeconds(0, 0) // Set to current minute at :00 seconds
      
      const previousMinute = new Date(currentMinute)
      previousMinute.setMinutes(previousMinute.getMinutes() - 1)
      
      const timeRange = {
        from: previousMinute.getTime(),
        to: currentMinute.getTime()
      }
      setLastTimeRange(timeRange)
      
      console.log(`📅 Fetching data for time range: ${previousMinute.toLocaleTimeString()} - ${currentMinute.toLocaleTimeString()}`)
      
      const result = await getOverviewAllApplication(timeRange)
      setData(result)
      console.log(`🔄 Data refreshed at ${new Date().toLocaleTimeString()}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch overview all application data')
      console.error('Error fetching overview all application data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Manual refresh function that also uses round time
  const manualRefresh = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Calculate time range for round time (current minute)
      const now = new Date()
      const currentMinute = new Date(now)
      currentMinute.setSeconds(0, 0) // Set to current minute at :00 seconds
      
      const previousMinute = new Date(currentMinute)
      previousMinute.setMinutes(previousMinute.getMinutes() - 1)
      
      const timeRange = {
        from: previousMinute.getTime(),
        to: currentMinute.getTime()
      }
      setLastTimeRange(timeRange)
      
      console.log(`📅 Manual refresh - Fetching data for time range: ${previousMinute.toLocaleTimeString()} - ${currentMinute.toLocaleTimeString()}`)
      
      const result = await getOverviewAllApplication(timeRange)
      setData(result)
      console.log(`🔄 Manual refresh completed at ${new Date().toLocaleTimeString()}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch overview all application data')
      console.error('Error fetching overview all application data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // Calculate delay until the next aligned boundary (e.g., 10s, 20s, 30s, ...)
  const calculateTimeToNextInterval = useCallback(() => {
    const now = new Date()
    const seconds = now.getSeconds() + now.getMilliseconds() / 1000
    const remainder = seconds % intervalSeconds
    const secondsUntilNextBoundary = remainder === 0 ? intervalSeconds : intervalSeconds - remainder
    const delayMs = Math.max(Math.round(secondsUntilNextBoundary * 1000), 1)
    return delayMs
  }, [intervalSeconds])

  // Helper to set next refresh label once
  const setNextRefreshLabel = useCallback(() => {
    const nextRefresh = new Date(Date.now() + calculateTimeToNextInterval())
    setNextRefreshTime(nextRefresh.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }))
  }, [calculateTimeToNextInterval])

  // Schedule periodic refresh aligned to boundary using recursive timeout
  const scheduleNextRefresh = useCallback(() => {
    const timeToNext = calculateTimeToNextInterval()
    console.log(`⏰ Auto refresh interval set: ${intervalSeconds}s. Next in ${timeToNext}ms (aligned)`)

    // Set label for the upcoming refresh time exactly at boundary
    setNextRefreshLabel()

    const timeoutId = setTimeout(() => {
      // On tick boundary
      fetchOverviewAllApplication()
      // Update next label and schedule again
      setNextRefreshLabel()
      scheduleNextRefresh()
    }, timeToNext)

    return timeoutId
  }, [calculateTimeToNextInterval, fetchOverviewAllApplication, intervalSeconds, setNextRefreshLabel])

  // (Removed continuous ticking UI timer; next refresh label updates only per interval)

  useEffect(() => {
    // Initial fetch
    fetchOverviewAllApplication()

    // Auto refresh setup
    if (autoRefresh) {
      const timeoutId = scheduleNextRefresh()
      return () => {
        clearTimeout(timeoutId)
      }
    }
  }, [fetchOverviewAllApplication, autoRefresh, scheduleNextRefresh, intervalSeconds])

  // Extract applications for easier use
  const applications = data?.data?.applications || []

  return {
    data,
    applications,
    loading,
    error,
    nextRefreshTime,
    intervalSeconds,
    timeRange: lastTimeRange,
    refetch: fetchOverviewAllApplication,
    manualRefresh,
  }
} 