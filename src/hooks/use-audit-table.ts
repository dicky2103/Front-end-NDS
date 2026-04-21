import { useState, useEffect } from 'react';
import { get } from '@/common/api';

//interface AuditTableResponse {
export interface AuditTableResponse {
  timestamp: string;
  application: string;
  ip_address: string;
  status: string;
  os_type_and_version: string;
  rule_passed: number;
  rule_failed: number;
  score: number;
  audit_status: string;
  audit_time: string;
}

interface UseAuditTableOptions {
  enabled?: boolean;
  refetchInterval?: number;
  application: string;
}

interface UseAuditTableReturn {
  data: AuditTableResponse[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useAuditTable = (options: UseAuditTableOptions): UseAuditTableReturn => {
  const {
    enabled = true,
    refetchInterval = 60000, // 1 minute default
    application
  } = options;

  const [data, setData] = useState<AuditTableResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!application) {
        setError('Application name is required');
        setLoading(false);
        return;
      }

      const response = await get(`audit-table/${encodeURIComponent(application)}`, {
        withAuth: true,
      });

      if (response.valid && response.data) {
        console.log('🎯 Audit Table data received:', response.data);
        // Handle nested data structure: response.data.data
        const actualData = (response.data as any).data || response.data;
        console.log('📊 Actual data to be set:', actualData);
        console.log('📊 Data type:', typeof actualData);
        console.log('📊 Data length:', Array.isArray(actualData) ? actualData.length : 'Not an array');
        setData(actualData as AuditTableResponse[]);
      } else {
        console.error('❌ Audit Table API error:', response.message);
        setError(response.message || 'Failed to fetch audit table data');
        setData([]);
      }
    } catch (err) {
      console.error('🚨 Audit Table fetch error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while fetching data');
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (enabled && application) {
      fetchData();
    }
  }, [enabled, application]);

  useEffect(() => {
    if (!enabled || refetchInterval <= 0 || !application) return;

    const interval = setInterval(fetchData, refetchInterval);
    return () => clearInterval(interval);
  }, [enabled, refetchInterval, application]);

  const refetch = () => {
    if (enabled && application) {
      fetchData();
    }
  };

  return {
    data,
    loading,
    error,
    refetch,
  };
};
