import { useState, useEffect, useCallback } from 'react';

interface HealthHistory {
  [appName: string]: {
    current: number;
    previous: number | null;
    timestamp: number;
  };
}

interface AppHealth {
  name: string;
  health: number;
}

export const useHealthHistory = (apps: AppHealth[], intervalMinutes: number = 5) => {
  const [healthHistory, setHealthHistory] = useState<HealthHistory>({});
  const [lastUpdate, setLastUpdate] = useState<number>(Date.now());

  // Function to update health history
  const updateHealthHistory = useCallback(() => {
    const currentTime = Date.now();
    const newHealthHistory: HealthHistory = {};
    
    apps.forEach(app => {
      const currentHealth = app.health;
      const appHistory = healthHistory[app.name];
      
      newHealthHistory[app.name] = {
        current: currentHealth,
        previous: appHistory?.current || null,
        timestamp: currentTime
      };
    });
    
    setHealthHistory(newHealthHistory);
    setLastUpdate(currentTime);
  }, [apps]); // Remove healthHistory dependency to prevent infinite loop

  // Effect to update health history every 5 minutes
  useEffect(() => {
    const intervalMs = intervalMinutes * 60 * 1000;
    
    // Initial update
    updateHealthHistory();
    
    // Set up interval
    const interval = setInterval(() => {
      updateHealthHistory();
    }, intervalMs);

    // Cleanup
    return () => clearInterval(interval);
  }, [updateHealthHistory, intervalMinutes]);

  // Function to manually update health history (useful for testing)
  const forceUpdate = useCallback(() => {
    updateHealthHistory();
  }, [updateHealthHistory]);

  // Function to get health trend for a specific app
  const getHealthTrend = useCallback((appName: string): 'up' | 'down' | 'stable' | null => {
    const appHistory = healthHistory[appName];
    if (!appHistory || appHistory.previous === null) {
      return null;
    }
    
    if (appHistory.current > appHistory.previous) {
      return 'up';
    } else if (appHistory.current < appHistory.previous) {
      return 'down';
    } else {
      return 'stable';
    }
  }, [healthHistory]);

  // Function to get health change percentage
  const getHealthChange = useCallback((appName: string): number | null => {
    const appHistory = healthHistory[appName];
    if (!appHistory || appHistory.previous === null) {
      return null;
    }
    
    return appHistory.current - appHistory.previous;
  }, [healthHistory]);

  return {
    healthHistory,
    lastUpdate,
    forceUpdate,
    getHealthTrend,
    getHealthChange,
    updateHealthHistory
  };
}; 