import { useState, useEffect } from 'react';
import { get } from '@/common/api';

interface UseApplicationsReturn {
  applications: string[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useApplications = (): UseApplicationsReturn => {
  const [applications, setApplications] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await get('applications', {
        withAuth: true,
      });

      if (response.valid && response.data) {
        console.log('🎯 Applications data received:', response.data);
        setApplications(response.data as string[]);
      } else {
        console.error('❌ Applications API error:', response.message);
        setError(response.message || 'Failed to fetch applications');
        setApplications([]);
      }
    } catch (err) {
      console.error('🚨 Applications fetch error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while fetching applications');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const refetch = () => {
    fetchApplications();
  };

  return {
    applications,
    loading,
    error,
    refetch,
  };
};
