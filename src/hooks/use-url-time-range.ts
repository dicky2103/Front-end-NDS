import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

interface TimeRangeParams {
  from?: string;
  to?: string;
  source?: string;
  app?: string;
  refresh?: string;
}

interface ParsedTimeRange {
  startTime: string;
  endTime: string;
  isCustom: boolean;
  customLabel: string;
}

export const useUrlTimeRange = (): ParsedTimeRange | null => {
  const searchParams = useSearchParams();
  const [timeRange, setTimeRange] = useState<ParsedTimeRange | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const source = searchParams.get('source');
    const app = searchParams.get('app');
    const refresh = searchParams.get('refresh');

    // Check if we have time range parameters from overview dashboard
    if (from && to && source === 'overview-dashboard') {
      try {
        const fromDate = new Date(parseInt(from));
        const toDate = new Date(parseInt(to));
        
        // Format dates for the custom time range
        const formatDate = (date: Date) => {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          const hours = String(date.getHours()).padStart(2, '0');
          const minutes = String(date.getMinutes()).padStart(2, '0');
          
          return `${year}-${month}-${day}T${hours}:${minutes}`;
        };

        const startTime = formatDate(fromDate);
        const endTime = formatDate(toDate);
        
        // Create custom label for display
        const formatDisplayDate = (date: Date) => {
          return date.toLocaleString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          });
        };

        const customLabel = `${formatDisplayDate(fromDate)} - ${formatDisplayDate(toDate)}`;

        setTimeRange({
          startTime,
          endTime,
          isCustom: true,
          customLabel
        });

        console.log('URL Time Range detected:', {
          from: fromDate.toISOString(),
          to: toDate.toISOString(),
          source,
          app,
          refresh
        });

      } catch (error) {
        console.error('Error parsing URL time range:', error);
        setTimeRange(null);
      }
    } else {
      setTimeRange(null);
    }
  }, [searchParams]);

  return timeRange;
}; 