import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ApexOptions } from 'apexcharts';
import './custom-chart-styles.css';
import { MetricLogAnomalyResponse } from '@/modules/models/anomaly-predictions';
import { format, formatDate } from 'date-fns';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

const colors = [
    '#4E88FF', '#00D8FF', '#FF4EC7', '#00E396', '#F9C80E', '#8C54FF',
    '#FF4560', '#FF7D00', '#7DFF6B', '#FF6EC7', '#1B998B', '#B28DFF',
    '#FF6666', '#3DDC97', '#F4A261', '#89CFF0'
]

interface MultipleScaleChartProps {
    dataCharts: MetricLogAnomalyResponse[];
    height: number;
    width: string;
    onZoomOut?: (minX: any, maxX: any) => void;
    minX?: any;
    maxX?: any;
    minXOnEmpty?: any;
    maxXOnEmpty?: any;
}

const MultipleScaleChart: React.FC<MultipleScaleChartProps> = ({
    dataCharts,
    height,
    width,
    onZoomOut,
    minX,
    maxX,
    minXOnEmpty,
    maxXOnEmpty,
}) => {
    const [zoomOutDisabled, setZoomOutDisabled] = useState(false)

    const toggleZoomOutButton = (disabled: boolean) => {
        const zoomOutButtons = document.querySelectorAll('.apexcharts-zoomout-icon');

        zoomOutButtons.forEach(button => {
            if (disabled) {
                button.classList.add('zoom-disabled');
            } else {
                button.classList.remove('zoom-disabled');
            }
        });
    }

    useEffect(() => {
        toggleZoomOutButton(zoomOutDisabled)
    }, [zoomOutDisabled]);

    useEffect(() => {
        setZoomOutDisabled(false)
    }, [dataCharts])

    if (!dataCharts || dataCharts.length === 0) {
        return (
            <div className="text-center text-2xl font-semibold text-white">
                DATA IS NOT AVAILABLE
            </div>
        )
    }

    const combinedSeries: ApexAxisChartSeries = [];

    dataCharts.forEach((item) => {
        combinedSeries.push({
            name: `${item.title}`,
            data: item.data.map(([date, number]) => ({ x: date, y: number }))
        });
    });

    const chartOptions: ApexOptions = {
        chart: {
            type: 'line',
            height: 160,
            animations: {
                enabled: false,
            },
            zoom: {
                enabled: true,
                type: 'x',
                autoScaleYaxis: true,
                zoomedArea: {
                    fill: { color: '#90CAF9', opacity: 0.4 },
                    stroke: { color: '#0D47A1', opacity: 0.4, width: 1 },
                },
            },
            toolbar: {
                tools: {
                    pan: false,
                    download: false,
                }
            },
            events: {
                updated(_, options) {
                    if (minX >= options.globals.minX && maxX <= options.globals.maxX) {
                        setZoomOutDisabled(true)
                        toggleZoomOutButton(true)
                    } else {
                        setZoomOutDisabled(false)
                        toggleZoomOutButton(false)
                    }
                },
                beforeResetZoom() {
                    return {
                        xaxis: {
                            min: minXOnEmpty,
                            max: maxXOnEmpty,
                        },
                    }
                },
                beforeZoom: (chartContext, { xaxis }) => {
                    // Zoomed out
                    if (xaxis.min < chartContext.minX && xaxis.max > chartContext.maxX) {
                        if (!zoomOutDisabled) {
                            onZoomOut && onZoomOut(
                                minX >= xaxis.min ? minX : xaxis.min,
                                maxX <= xaxis.max ? maxX : xaxis.max,
                            )
                        }

                        if (minX >= xaxis.min && maxX <= xaxis.max) {
                            setZoomOutDisabled(true)
                            return {
                                xaxis: {
                                    min: minX,
                                    max: maxX,
                                }
                            }
                        } else {
                            setZoomOutDisabled(false)
                        }
                        return {
                            xaxis: {
                                min: minX >= xaxis.min ? minX : xaxis.min,
                                max: maxX <= xaxis.max ? maxX : xaxis.max,
                            }
                        }
                    }
                },
            },
        },
        xaxis: {
            type: 'datetime',
            labels: {
                formatter(value, _, __) {
                    const date = new Date(value);
                    return formatDate(date, "yyyy-MM-dd HH:mm").split(" ")
                },
                style: {
                    colors: 'white', // White color for x-axis text
                },
                rotate: 0,
                hideOverlappingLabels: true,
                trim: true,
            },
            min: dataCharts.every(series => series.data.length <= 0) ? minXOnEmpty : undefined,
            max: dataCharts.every(series => series.data.length <= 0) ? maxXOnEmpty : undefined,
        },
        yaxis: dataCharts.map((metric, index) => ({
            min: 0,
            title: {
                text: metric.title,
                style: {
                    color: 'white', // White color for y-axis text
                },
            },
            opposite: index !== 0 && index >= Math.ceil((dataCharts.length - 1) / 2),
            labels: {
                formatter: (value: number) => {
                    // Check if the metric title or scale indicates it's "error rate"
                    if (metric.title.includes("Error Rate")) {
                        const errorRateFormatter = new Intl.NumberFormat('id-ID', {
                            minimumFractionDigits: 6, // Show 6 decimal places for error rate
                            maximumFractionDigits: 6,
                        });
                        return errorRateFormatter.format(value); // Format with six decimal places
                    }

                    // Check if the metric title or scale indicates it's "amount"
                    if (metric.title.includes("Amount")) {
                        const rupiahFormatter = new Intl.NumberFormat('id-ID', {
                            style: 'currency',
                            currency: 'IDR',
                            minimumFractionDigits: 2, // Show 2 decimal places
                            maximumFractionDigits: 2, // Limit to 2 decimal places
                        });
                        return rupiahFormatter.format(value).replace("Rp", "Rp."); // Add dot after "Rp."
                    }

                    // Handle small decimal numbers (less than 1 but greater than 0)
                    if (value < 1 && value > 0) {
                        return value.toString(); // Show full precision for small decimal values
                    }

                    // Dynamically handle formatting for integers and non-integers
                    if (value === Math.floor(value)) {
                        // No decimals for whole numbers
                        const integerFormatter = new Intl.NumberFormat('id-ID');
                        return integerFormatter.format(value); // Format without decimals
                    } else {
                        // Two decimal places for non-integers
                        const numberFormatter = new Intl.NumberFormat('id-ID', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        });
                        return numberFormatter.format(value); // Format with two decimal places
                    }
                },

                style: {
                    colors: 'white', // White color for axis text
                },
            },
            seriesName: metric.title,
            tooltip: {
                // enabled: index === 0 || index === 1,
                enabled: true,
                x: {
                    formatter: (val: any) => {
                        const timestamp = typeof val === 'number' && val < 1e12 ? val * 1000 : val;  // Handle seconds to milliseconds
                        const date = new Date(timestamp);
                        // console.log(val, date);

                        return format(date, 'yyyy-MM-dd HH:mm:ss');  // Correct format with date-fns
                    }
                },
            },
            axisBorder: {
                show: true, // Show the Y-axis line
                color: colors[index % (colors.length)], // Color for the Y-axis line
                width: 2, // Adjust the width of the Y-axis line
            },
        })),
        tooltip: {
            x: {
                formatter: (value) => {
                    const date = new Date(value);
                    return formatDate(date, "yyyy-MM-dd HH:mm:ss")
                },
            },
        },
        stroke: {
            curve: 'smooth',
            width: 4,
        },
        markers: {
            size: 0.0000001, // Workaround hover marker not showing because discrete options
            hover: {
                size: 6, // Size of the marker when hovered
            },
            discrete: dataCharts.flatMap((metric, index) => metric.anomalies.map(a => (
                {
                    seriesIndex: index, // Index of the series
                    dataPointIndex: metric.data.findIndex(d => d[0] === a[0]), // Index of the data point to display a marker
                    fillColor: '#FF0000', // Custom fill color for the specific marker
                    strokeColor: '#FF0000',
                    size: 6, // Custom size for the specific marker
                })
            ))
        },
        grid: {
            row: {
                colors: ['transparent', 'transparent'],
                opacity: 1.5,
            },
        },
        legend: {
            labels: {
                colors: 'white'
            }
        },
        colors: colors,
    };


    return (
        <div className="flex flex-col gap-4">
            <Chart
                options={chartOptions}
                series={combinedSeries}
                type="line"
                height={height}
                width={width}
            />
        </div>
    );
};

export default MultipleScaleChart;
