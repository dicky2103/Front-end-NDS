import { useState, useEffect } from 'react';
import { get } from '@/common/api';
import { HardeningServer } from '@/components/dashboard/overview-all-aplication/hardening-server-application';

interface UseHardeningServerOptions {
  enabled?: boolean;
  refetchInterval?: number;
  startTime?: string;
  endTime?: string;
}

interface UseHardeningServerReturn {
  data: HardeningServer[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  total: number;
}

export const useHardeningServer = (options: UseHardeningServerOptions = {}): UseHardeningServerReturn => {
  const {
    enabled = true,
    refetchInterval = 60000, // 1 minute default
    startTime,
    endTime
  } = options;

  const [data, setData] = useState<HardeningServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Use provided time range or default to last 24 hours
      const now = new Date();
      const defaultStartTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const params = new URLSearchParams({
        start_time: startTime || defaultStartTime.toISOString().slice(0, 19).replace('T', ' '),
        end_time: endTime || now.toISOString().slice(0, 19).replace('T', ' ')
      });

      const response = await get(`/api/v1/hardening-server?${params.toString()}`);

      if (response.valid && response.data) {
        console.log('🎯 Hardening Server data received:', response.data);
        
        // Handle both direct data and nested response structure
        let serverData: HardeningServer[] = [];
        let serverTotal = 0;

        if (response.data && typeof response.data === 'object' && 'data' in response.data && Array.isArray((response.data as any).data)) {
          // Nested response structure
          serverData = (response.data as any).data;
          serverTotal = (response.data as any).total || serverData.length;
        } else if (Array.isArray(response.data)) {
          // Direct array response
          serverData = response.data;
          serverTotal = serverData.length;
        } else {
          console.warn('⚠️ Unexpected response structure:', response.data);
          serverData = [];
          serverTotal = 0;
        }

        setData(serverData);
        setTotal(serverTotal);
      } else {
        console.error('❌ Hardening Server API error:', response.message);
        setError(response.message || 'Failed to fetch hardening server data');
        setData([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('🚨 Hardening Server fetch error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while fetching data');
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    if (enabled) {
      fetchData();
    }
  }, [enabled, startTime, endTime]);

  // Set up refetch interval
  useEffect(() => {
    if (!enabled || refetchInterval <= 0) return;

    const interval = setInterval(fetchData, refetchInterval);
    return () => clearInterval(interval);
  }, [enabled, refetchInterval, startTime, endTime]);

  const refetch = () => {
    if (enabled) {
      fetchData();
    }
  };

  return {
    data,
    loading,
    error,
    refetch,
    total
  };
};

// Hook for paginated data
export const useHardeningServerPaginated = (
  page: number = 1,
  limit: number = 10,
  options: UseHardeningServerOptions = {}
): UseHardeningServerReturn & { page: number; limit: number } => {
  const {
    enabled = true,
    refetchInterval = 60000,
    startTime,
    endTime
  } = options;

  const [data, setData] = useState<HardeningServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Use provided time range or default to last 24 hours
      const now = new Date();
      const defaultStartTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const params = new URLSearchParams({
        start_time: startTime || defaultStartTime.toISOString().slice(0, 19).replace('T', ' '),
        end_time: endTime || now.toISOString().slice(0, 19).replace('T', ' '),
        page: page.toString(),
        limit: limit.toString()
      });

      const response = await get(`/api/v1/hardening-server/paginated?${params.toString()}`);

      if (response.valid && response.data) {
        console.log('🎯 Hardening Server paginated data received:', response.data);
        
        // Handle both direct data and nested response structure
        let serverData: HardeningServer[] = [];
        let serverTotal = 0;

        if (response.data && typeof response.data === 'object' && 'data' in response.data && Array.isArray((response.data as any).data)) {
          // Nested response structure
          serverData = (response.data as any).data;
          serverTotal = (response.data as any).total || serverData.length;
        } else if (Array.isArray(response.data)) {
          // Direct array response
          serverData = response.data;
          serverTotal = serverData.length;
        } else {
          console.warn('⚠️ Unexpected response structure:', response.data);
          serverData = [];
          serverTotal = 0;
        }

        setData(serverData);
        setTotal(serverTotal);
      } else {
        console.error('❌ Hardening Server paginated API error:', response.message);
        setError(response.message || 'Failed to fetch hardening server data');
        setData([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('🚨 Hardening Server paginated fetch error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while fetching data');
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  // Fetch when page or limit changes
  useEffect(() => {
    if (enabled) {
      fetchData();
    }
  }, [enabled, page, limit, startTime, endTime]);

  // Set up refetch interval
  useEffect(() => {
    if (!enabled || refetchInterval <= 0) return;

    const interval = setInterval(fetchData, refetchInterval);
    return () => clearInterval(interval);
  }, [enabled, refetchInterval, page, limit, startTime, endTime]);

  const refetch = () => {
    if (enabled) {
      fetchData();
    }
  };

  return {
    data,
    loading,
    error,
    refetch,
    total,
    page,
    limit
  };
}; 