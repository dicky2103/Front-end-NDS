import dynamic from 'next/dynamic';
import { ApexOptions } from 'apexcharts';
import { useEffect, useRef, useState, useMemo, memo } from 'react';
import Skeleton from '@/components/system/Skeleton/Skeleton';
import { format, isEqual, startOfDay } from 'date-fns';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

interface DynamicUpdatingChartProps {
  series: any[];
  title?: string;
  startTime: string;
  endTime: string;
  onZoomOut: (minX: number, maxX: number) => void;
}

const DynamicUpdatingChart = memo(({
  series,
  title,
  startTime,
  endTime,
  onZoomOut,
}: DynamicUpdatingChartProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [zoomOutDisabled, setZoomOutDisabled] = useState(false);
  const [xaxisRange, setXaxisRange] = useState({
    min: new Date(startTime).getTime(),
    max: new Date(endTime).getTime(),
  });

  const chartRef = useRef<HTMLDivElement>(null);
  const maxStartTime = new Date().getTime();
  const threeHoursInMillis = 3 * 60 * 60 * 1000;

  const now = Date.now();
  const minRange = xaxisRange.min;
  const minRangeDate = new Date(minRange);

  // Check if the start and end time are from the current date
  const isSameDate = isEqual(
    new Date(minRangeDate.getFullYear(), minRangeDate.getMonth(), minRangeDate.getDate(), 0, 0, 0, 0),
    startOfDay(now)
  );

  // Utility function to toggle the zoom-out button's state
  const toggleZoomOutButton = (disabled: boolean) => {
    const zoomOutButtons = document.querySelectorAll('.apexcharts-zoomout-icon');
    zoomOutButtons.forEach(button => {
      button.classList.toggle('zoom-disabled', disabled);
    });
  };

  useEffect(() => {
    toggleZoomOutButton(zoomOutDisabled);
  }, [zoomOutDisabled]);

  useEffect(() => {
    setZoomOutDisabled(false);
  }, [series]);

  useEffect(() => {
    const chartElement = chartRef.current;

    if (chartElement) {
      // Disable scroll-based zoom by preventing the wheel event at the container level
      const preventScrollZoom = (e: WheelEvent) => {
        if (e.target && chartElement.contains(e.target as Node)) {
          e.preventDefault();
        }
      };

      document.addEventListener('wheel', preventScrollZoom, { passive: false });

      return () => {
        document.removeEventListener('wheel', preventScrollZoom);
      };
    }
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      {
        root: null,
        rootMargin: '200px',
        threshold: 0.25,
      }
    );

    if (chartRef.current) {
      observer.observe(chartRef.current);
    }

    return () => {
      if (chartRef.current) {
        observer.unobserve(chartRef.current);
      }
    };
  }, []);

  const seriesWithColors = useMemo(() => {
    return series.map((s, index) => ({
      ...s,
      color: s.color || ['yellow', 'red', 'green', 'blue', 'pink', 'orange', 'purple'][index % 7],
    }));
  }, [series]);

  const options: ApexOptions = useMemo(() => ({
    chart: {
      group: 'overview',
      type: 'line',
      height: 160,
      toolbar: {
        show: true,
        tools: {
          pan: false,
          download: false,
        },
      },
      zoom: {
        enabled: true,
        type: 'x',
        autoScaleYaxis: true,
      },
      events: {
        updated: (_, options) => {
          const minX = options?.globals?.minX || 0;
          const maxX = options?.globals?.maxX || 0;

          if (
            minX >= xaxisRange.min &&
            maxX <= xaxisRange.max &&
            (now - minX) <= threeHoursInMillis
          ) {
            setZoomOutDisabled(true);
            toggleZoomOutButton(true);
          } else {
            setZoomOutDisabled(false);
            toggleZoomOutButton(false);
          }
        },
        beforeZoom: (chartContext, { xaxis }) => {
          const newMin = Math.max(xaxis.min, maxStartTime - threeHoursInMillis);
          const newMax = Math.min(xaxis.max, maxStartTime);

          // If the date is not the current date, disable zoom-in and zoom-out
          if (!isSameDate) {
            setZoomOutDisabled(true);
            toggleZoomOutButton(true);
            return { xaxis: { min: xaxisRange.min, max: xaxisRange.max } };
          }

          // Handle zoom-out logic
          if (zoomOutDisabled) {
            console.log('Zoom-out is disabled');
            return { xaxis: { min: xaxisRange.min, max: xaxisRange.max } };
          }

          // Trigger parent callback with new min/max
          onZoomOut(newMin, newMax);
          return { xaxis: { min: newMin, max: newMax } };
        },
      },
    },
    xaxis: {
      min: xaxisRange.min,
      max: xaxisRange.max,
      type: 'datetime',
      labels: {
        formatter: (value) => {
          const date = new Date(value);
          return format(date, 'yyyy-MM-dd HH:mm');
        },
        style: {
          colors: 'white',
        },
      },
    },
    yaxis: {
      labels: {
        style: {
          colors: 'white',
        },
      },
    },
    tooltip: {
      x: {
        formatter: (value) => {
          const date = new Date(value);
          return format(date, 'yyyy-MM-dd HH:mm');
        },
      },
    },
    stroke: {
      curve: 'smooth',
      width: 1.5,
    },
    grid: {
      borderColor: '#bdbdbd',
    },
    legend: {
      show: true,
      position: 'bottom',
      horizontalAlign: 'center',
      labels: {
        colors: 'white',
      },
    },
  }), [xaxisRange, maxStartTime, threeHoursInMillis, isSameDate]);

  return (
    <div ref={chartRef}>
      {!isVisible ? (
        <Skeleton height={400} />
      ) : (
        <Chart
          options={options}
          series={seriesWithColors as ApexAxisChartSeries}
          type="line"
          height={400}
          width="100%"
        />
      )}
    </div>
  );
});

export default DynamicUpdatingChart;
