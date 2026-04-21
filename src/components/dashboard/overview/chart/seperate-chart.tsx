import React from 'react';
import DynamicUpdatingChart from '../chart/dynamic-updating-chart'; // Assuming you already have this component
import { MetricsResponse } from '@/modules/models/overviews';

interface SeparateChartsProps {
    chartData: MetricsResponse[]; // The data for the charts
    startTime: string;           // Shared start time for charts
    endTime: string;             // Shared end time for charts
    onZoomOut: () => void;       // Shared zoom-out handler for charts
}

const SeparateCharts: React.FC<SeparateChartsProps> = ({ chartData, startTime, endTime, onZoomOut }) => {
    const colors = ['yellow', 'red', 'green', 'blue', 'pink', 'orange', 'purple'];

    if (!chartData || chartData.length === 0) {
        return <div className="text-center text-white font-bold">No Data Available for Separate Charts</div>;
    }

    return (
        <div className="flex flex-col gap-6">
            {chartData.map((item, index) => (
                <div key={index} className="p-2">
                    <h3 className="text-white text-lg font-bold mb-2">{item.title}</h3>
                    <DynamicUpdatingChart
                        series={[
                            {
                                name: item.title,
                                data: item.data,
                                color: colors[index % colors.length], // Pass unique color for each chart
                            },
                        ]}
                        startTime={startTime}
                        endTime={endTime}
                        onZoomOut={onZoomOut} // Shared zoom-out handler
                    />
                </div>
            ))}
        </div>
    );
};

export default SeparateCharts;
