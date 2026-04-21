import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import GraphWrapper from '../wrapper/graph-wrapper';
import DynamicUpdatingChart from '../chart/dynamic-updating-chart';
import { handleStartEnd } from '@/helper';
import { GetChartsOverview } from '@/modules/usecases/overviews';
import { MetricsResponse } from '@/modules/models/overviews';
import { Collapse } from '@mui/material';
import { ChevronDown, ChevronUp } from 'react-feather';
import useUpdateEffect from '@/hooks/use-update-effect';
import DropdownAnomalyGraphic from '../button/dropdown-anomaly-graphic';
import { format } from 'date-fns';
import SeparateCharts from '../chart/seperate-chart';
import Toggle, { ToggleOption } from '../../anomaly/button/toggle';

interface DynamicChartPanelProps {
  timeRange: string;
}

interface TimeRange {
  startTime: string;
  endTime: string;
  metrics?: string[];
}

// Define the exposed methods type
export interface DynamicChartPanelHandle {
  refresh: (timeRange: string) => void;
}


const toggleOptions = [
  {
    id: 'combined-view',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="12" height="12" viewBox="0 0 438.536 438.536">
        <g>
          <path d="M414.41 24.123C398.333 8.042 378.963 0 356.315 0H82.228C59.58 0 40.21 8.042 24.126 24.123 8.045 40.207.003 59.576.003 82.225v274.084c0 22.647 8.042 42.018 24.123 58.102 16.084 16.084 35.454 24.126 58.102 24.126h274.084c22.648 0 42.018-8.042 58.095-24.126 16.084-16.084 24.126-35.454 24.126-58.102V82.225c-.001-22.649-8.043-42.021-24.123-58.102z" fill="#ffffff"></path>
        </g>
      </svg>
    ),
  },
  {
    id: 'separate-view',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" height="12" width="12" viewBox="0 0 512 512">
        <g>
          <path d="m40.421 296.421c-22.289 0-40.421-18.132-40.421-40.421s18.132-40.421 40.421-40.421h431.158c22.289 0 40.421 18.132 40.421 40.421s-18.132 40.421-40.421 40.421z" fill="#ffffff"></path>
          <path d="m40.421 107.789c-22.289 0-40.421-18.131-40.421-40.421s18.132-40.421 40.421-40.421h431.158c22.289 0 40.421 18.132 40.421 40.421s-18.132 40.421-40.421 40.421z" fill="#ffffff"></path>
          <path d="m40.421 485.053c-22.289 0-40.421-18.132-40.421-40.421s18.132-40.421 40.421-40.421h431.158c22.289 0 40.421 18.132 40.421 40.421s-18.132 40.421-40.421 40.421z" fill="#ffffff"></path>
        </g>
      </svg>
    ),
  },
];


const DynamicChartPanel = forwardRef<DynamicChartPanelHandle, DynamicChartPanelProps>(({ timeRange }, ref) => {
  const [isCombinedView, setIsCombinedView] = useState(false); // true for Chart 1, false for Chart 2
  const [zoomCount, setZoomCount] = useState(0);
  const [expanded, setExpanded] = useState(false); // State to toggle the collapsible section
  const [chartData, setChartData] = useState<MetricsResponse[] | null>(null); // null indicates a failed fetch
  const [selectedListDropdown, setSelectedListDropdown] = useState<string[]>([]); // Track selected services
  const [isLoading, setIsLoading] = useState(false);
  const [lastTimeRange, setLastTimeRange] = useState<TimeRange>(handleStartEnd(timeRange)); // Updated type
  const [paramsTime, setParamsTime] = useState(handleStartEnd(timeRange));
  const [fetchRequired, setFetchRequired] = useState(true);

  // Use useImperativeHandle to expose the custom method
  useImperativeHandle(ref, () => ({
    refresh(timeRange) {
      if (!expanded) return;
      setIsLoading(true);
      setFetchRequired(true);
      const customParamsTime = handleStartEnd(timeRange);
      setParamsTime(customParamsTime);
      fetchData(customParamsTime);
    },
  }));

  useUpdateEffect(() => {
    setParamsTime(handleStartEnd(timeRange));
    setFetchRequired(true);
    if (expanded) {
      setIsLoading(true);
      fetchData(handleStartEnd(timeRange));
    }
  }, [timeRange]);

  useUpdateEffect(() => {
    if (!expanded || !fetchRequired) return;
    setIsLoading(true);
    fetchData();
  }, [expanded]);


  const handleSelect = (value: ToggleOption) => {
    if (value.id === 'separate-view') {
      setIsCombinedView(false);
    } else {
      setIsCombinedView(true);
    }
  };

  // Fetch Chart Data
  function fetchData(customParamsTime?: { startTime: string; endTime: string }) {
    if (selectedListDropdown.length === 0) return; // Ensure there's at least one service selected

    const { startTime, endTime } = customParamsTime || paramsTime;

    // Add the selectedListDropdown as service_name
    GetChartsOverview({
      start_time: startTime,
      end_time: endTime,
      metrics: selectedListDropdown, // Add the selectedListDropdown as a parameter
    })
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setChartData(res.data);
          setLastTimeRange({
            startTime,
            endTime,
            metrics: selectedListDropdown, // Save service_name in the state
          });
        } else {
          setChartData(null); // No data available
        }
      })
      .catch(() => {
        setChartData(null); // API call failed
      })
      .finally(() => {
        setIsLoading(false);
        setFetchRequired(false);
      });
  }

  // Zoom-out handler
  const handleZoomOut = () => {
    // Define the zoom levels (in minutes) for each zoom-out action
    const zoomLevels = [30, 60, 180]; // 15 minutes, 30 minutes, 1 hour, 3 hours

    // Determine how much time to subtract based on the current zoom level
    let timeToSubtract = zoomLevels[zoomCount]; // zoomCount tracks how many times zoom-out was clicked

    // Update zoomCount after each zoom-out, but limit it to 3 so it won't go beyond 3 hours
    setZoomCount(prevCount => Math.min(prevCount + 1, zoomLevels.length - 1)); // Prevent zoomCount from exceeding 3 (0 -> 3)

    // Calculate new start time based on how much time to subtract
    // Get the previous start time and subtract the timeToSubtract (converted to milliseconds)
    const newStartTime = new Date(new Date(lastTimeRange.startTime).getTime() - timeToSubtract * 60 * 1000);

    // Set the end time to be the same (no change to the end time)
    const newEndTime = new Date(lastTimeRange.endTime);

    // Format the new start and end times into the format required by the API
    const formattedStartTime = format(newStartTime, 'yyyy-MM-dd HH:mm:ss');
    const formattedEndTime = format(newEndTime, 'yyyy-MM-dd HH:mm:ss');

    // Hit the API with the new start and end times
    fetchData({ startTime: formattedStartTime, endTime: formattedEndTime });
  };


  useEffect(() => {
    fetchData();
  }, [selectedListDropdown]); // Runs when selected services change

  return (
    <div className="card flex flex-col gap-8">
      <div
        className="flex gap-[10px] items-center justify-between cursor-pointer"
        onClick={() => setExpanded((prev) => !prev)} // Toggle open/close on click
      >
        <span className="font-bold text-white text-2xl">Anomaly By Timeseries</span>
        {expanded ? <ChevronUp size={24} color="white" /> : <ChevronDown size={24} color="white" />}
      </div>
      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <div className="flex justify-end gap-4 mb-6">
          <div className='flex flex-col gap-6'>
            <DropdownAnomalyGraphic onSelectData={(value) => setSelectedListDropdown(value)} />
            <div className="flex flex-row self-end">
              <Toggle
                defaultToggle={toggleOptions[1]} // default is 'Separate View'
                toggleList={toggleOptions}
                handleSelect={handleSelect}
              />
            </div>

          </div>
        </div>

        <GraphWrapper isLoading={isLoading}>
          {isLoading ? null : chartData && chartData.length > 0 ? (
            isCombinedView ? (
              // Render Combined Chart
              <DynamicUpdatingChart
                series={chartData.map((item) => ({
                  name: item.title,
                  data: item.data,
                }))}
                startTime={lastTimeRange.startTime}
                endTime={lastTimeRange.endTime}
                onZoomOut={handleZoomOut}
              />
            ) : (
              // Render Separate Charts
              <SeparateCharts
                chartData={chartData} // Pass the chart data
                startTime={lastTimeRange.startTime} // Shared start time
                endTime={lastTimeRange.endTime}     // Shared end time
                onZoomOut={handleZoomOut}           // Zoom-out handler
              />

            )
          ) : (
            <div className="text-center text-white font-bold">Data is Unavailable</div>
          )}
        </GraphWrapper>
      </Collapse>
    </div>
  );
});

export default DynamicChartPanel;
