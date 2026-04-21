import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import Button from '@/components/system/Button/Button';
import Skeleton from '@/components/system/Skeleton/Skeleton';
import { GetDataSourceChartsOverview } from '@/modules/usecases/overviews';
import useDebounce from '@/hooks/use-debounce';

export interface ListDropdownResponse {
    key: string;
    title: string;
}

interface DropdownAnomalyGraphicProps {
    onSelectData: (value: string[]) => void;
}

const DropdownAnomalyGraphic: React.FC<DropdownAnomalyGraphicProps> = ({
    onSelectData,
}) => {
    const [data, setData] = useState<string[]>([]);
    const [currentSelectedData, setCurrentSelectedData] = useState<string[]>([]); // Default to empty
    const [isLoading, setIsLoading] = useState(true);
    const [isOpen, setIsOpen] = useState(false);
    const [position, setPosition] = useState<number>(0);
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const dropdownContainerRef = useRef<HTMLDivElement | null>(null);

    const toggleDropdown = () => setIsOpen((prev) => !prev);

    const handleClickOutside = (event: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
            setIsOpen(false);
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await GetDataSourceChartsOverview();
                if (res.data) {
                    const fetchedData = res.data.map((item) => item.key);
                    setData(fetchedData);

                    // Default to "error rate brimo" and "error rate apm" if they exist
                    const defaultSelections = ['error rate brimo', 'error rate apm'];
                    const validDefaults = defaultSelections.filter((item) =>
                        fetchedData.includes(item)
                    );

                    setCurrentSelectedData(['ALL', ...fetchedData]);
                } else {
                    console.warn('Response data is null.');
                    setData([]);
                }
            } catch (err) {
                console.error('Error fetching services list:', err);
                setData([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);



    useEffect(() => {
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    useLayoutEffect(() => {
        const containerHeight = dropdownContainerRef.current?.clientHeight || 0;
        const buttonPos = dropdownRef.current?.offsetTop || 0;
        const buttonHeight = dropdownRef.current?.clientHeight || 0;
        const emptySpaceDown = window.innerHeight + window.scrollY - (buttonHeight + buttonPos);

        setPosition(
            buttonPos + containerHeight > emptySpaceDown
                ? 0 - containerHeight - 4
                : buttonHeight + 4
        );
    }, [isOpen]);

    useDebounce(() => {
        // Pass "ALL" or the selected data to the parent component
        onSelectData(
            currentSelectedData.includes('ALL') ? data : currentSelectedData
        );
    }, 750, [currentSelectedData, data]);

    const handleSelectData = (value: string) => {
        if (value === 'ALL') {
            // Toggle "ALL" selection
            setCurrentSelectedData((prev) =>
                prev.includes('ALL') ? [] : ['ALL']
            );
        } else {
            setCurrentSelectedData((prev) => {
                const updated = prev.includes(value)
                    ? prev.filter((item) => item !== value)
                    : [...prev.filter((item) => item !== 'ALL'), value]; // Remove "ALL" if selecting specific items
                return updated.length === data.length ? ['ALL'] : updated; // Automatically select "ALL" if all options are selected
            });
        }
    };

    if (isLoading) {
        return <Skeleton width={200} height={48} />;
    }

    return (
        <div className="relative inline-block text-left self-end" ref={dropdownRef}>
            <Button onClick={toggleDropdown}>
                {currentSelectedData.length === 0
                    ? 'Select an option'
                    : currentSelectedData.includes('ALL')
                        ? 'All'
                        : currentSelectedData.join(', ')}
                <svg
                    className="w-2.5 h-2.5 ml-2"
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 10 6"
                >
                    <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="m1 1 4 4 4-4"
                    />
                </svg>
            </Button>


            {isOpen && (
                <div
                    ref={dropdownContainerRef}
                    className="absolute right-0 bg-white rounded-lg shadow-lg z-50 flex w-auto max-h-96 overflow-auto scrollbar mt-4"
                >
                    <ul className="text-sm text-gray-800 w-48">
                        <li>
                            <div
                                onClick={() => handleSelectData('ALL')}
                                className="cursor-pointer block px-4 py-3 hover:bg-gray-200 hover:rounded-lg"
                            >
                                <input
                                    type="checkbox"
                                    checked={currentSelectedData.includes('ALL')}
                                    className="mr-2"
                                    readOnly
                                />
                                All
                            </div>
                        </li>
                        {data.map((dataSelection, dsid) => (
                            <li key={dsid}>
                                <div
                                    onClick={() => handleSelectData(dataSelection)}
                                    className="cursor-pointer block px-4 py-3 hover:bg-gray-200 hover:rounded-lg"
                                >
                                    <input
                                        type="checkbox"
                                        checked={currentSelectedData.includes(dataSelection)}
                                        className="mr-2"
                                        readOnly
                                    />
                                    {dataSelection}
                                </div>
                            </li>
                        ))}
                    </ul>

                </div>
            )}
        </div>
    );
};

export default DropdownAnomalyGraphic;
