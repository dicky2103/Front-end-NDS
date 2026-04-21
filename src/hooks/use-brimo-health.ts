import { useState, useEffect } from 'react'
import { GetBrimoHealthScore } from '@/modules/usecases/overviews'
import { handleStartEnd } from '@/helper'

interface BrimoHealthResponse {
  health_score: string
}

export const useBrimoHealth = (enabled: boolean = true, interval: number = 60000) => {
  const [healthScore, setHealthScore] = useState<number>(100)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const fetchBrimoHealth = async () => {
    if (!enabled) return

    setLoading(true)
    setError(null)

    try {
      const { startTime, endTime } = handleStartEnd('10m')
      
      const response = await GetBrimoHealthScore({
        start_time: startTime,
        end_time: endTime,
      })

      if (response.data && response.data.health_score) {
        // Convert percentage string to number (remove % and parse)
        const healthString = response.data.health_score
        const healthNumber = parseFloat(healthString.replace('%', ''))
        setHealthScore(healthNumber)
      } else {
        setHealthScore(100) // Default value
      }
    } catch (err) {
      console.error('Error fetching BRIMO health:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch BRIMO health data')
      setHealthScore(100) // Fallback value
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBrimoHealth()

    if (enabled && interval > 0) {
      const intervalId = setInterval(fetchBrimoHealth, interval)
      return () => clearInterval(intervalId)
    }
  }, [enabled, interval])

  return {
    healthScore,
    loading,
    error,
    refetch: fetchBrimoHealth,
  }
} 