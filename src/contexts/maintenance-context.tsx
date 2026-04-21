'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { GetSetting } from '@/modules/usecases/user-management';
import { usePathname } from 'next/navigation'; // Correct hook for path changes in App Directory

const MaintenanceContext = createContext({
    isMaintenance: false, // Default to false if no data
    setIsMaintenance: (value: boolean) => { },
});

export const MaintenanceProvider = ({ children }: { children: React.ReactNode }) => {
    const [isMaintenance, setIsMaintenance] = useState<boolean | null>(null); // Use `null` to indicate loading
    const [loading, setLoading] = useState(true); // Loading state to manage UI during fetch
    const pathname = usePathname(); // Access the current pathname to track route changes

    // Function to fetch maintenance status
    const fetchMaintenanceStatus = async () => {
        try {
            // console.log('Fetching maintenance status...');
            const response = await GetSetting();
            // console.log('Maintenance status fetched:', response);

            if (response?.data?.is_maintenance !== undefined) {
                setIsMaintenance(response.data.is_maintenance);
                // console.log('Maintenance status:', response.data.is_maintenance);
            } else {
                setIsMaintenance(false); // Default to false if data is missing
                // console.log('No maintenance status, setting to false');
            }
        } catch (error) {
            console.error('Failed to fetch maintenance status:', error);
            setIsMaintenance(false); // Fallback to false on error
        } finally {
            setLoading(false); // Done loading
            // console.log('Loading complete');
        }
    };

    // Effect to handle route changes and set an interval for fetching
    useEffect(() => {
        // Fetch maintenance status initially
        fetchMaintenanceStatus();

        // Set up an interval for periodic fetching
        const intervalId = setInterval(fetchMaintenanceStatus, 2 * 60 * 1000); // Every 2 minutes

        return () => clearInterval(intervalId); // Clean up interval on unmount
    }, [pathname]); // Dependency array includes pathname to listen for route changes

    // Show a loading state while fetching
    if (loading || isMaintenance === null) {
        // console.log('Loading or maintenance status is null...');
        return <div></div>; // You can show a loading spinner here if needed
    }

    // console.log('Maintenance status is:', isMaintenance);

    return (
        <MaintenanceContext.Provider value={{ isMaintenance, setIsMaintenance }}>
            {children}
        </MaintenanceContext.Provider>
    );
};

export const useMaintenance = () => useContext(MaintenanceContext);
