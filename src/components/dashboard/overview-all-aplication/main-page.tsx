"use client"

import React, { useState, useEffect, useRef, useCallback } from "react";
import "./main-page.css"; // Import CSS
import { useOverviewAllApplicationRoundTime } from "@/hooks/use-overview-all-application-round-time";
import { useHealthHistory } from "@/hooks/use-health-history";
import { GetSetting } from '@/modules/usecases/user-management';
import { timer } from "rxjs";

/**
 * Application Overview Dashboard Component
 * 
 * Features:
 * - Real-time health monitoring for BRIMO, BRISPOT, NDS, ESB, and QLola applications
 * - Auto refresh enabled for Grafana dashboards (5 seconds interval)
 * - Time range configuration for each application
 * - Health trend tracking with visual indicators
 * - Security audit integration
 * - Anomaly alerts with navigation
 * 
 * Auto Refresh Configuration:
 * - External Grafana dashboards: Auto refresh every 5 seconds via URL parameter
 * - Internal BRIMO dashboard: No auto refresh (manual refresh only)
 * - Time range: Last 1 minute for all applications
 * 
 * Recent Updates:
 * - Added auto refresh parameter (refresh=5s) to external Grafana dashboard URLs
 * - Enhanced logging for auto refresh configuration
 * - Improved error handling with fallback mechanisms
 * - Added comprehensive documentation in AUTO_REFRESH_FEATURE.md
 */

// Function to play synthetic beep sound
function playBeep() {
  const audioContext = new (window.AudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(300, audioContext.currentTime);

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  gainNode.gain.value = 10

  oscillator.start(audioContext.currentTime);
  gainNode.gain.setValueAtTime(1, audioContext.currentTime); // Start at full volume
  oscillator.stop(audioContext.currentTime + 0.5);
}

function beep(time: number) {
  for (let b = 0; b < time; b++) {
    timer(b * 1000).subscribe(playBeep)
  }
}

// Dashboard data with links for each application
const dashboardLinks = {
  "BRIMO": "/dashboard",
  "BRISPOT": "https://thor.bri.co.id/d/beb9e92b-16fc-438e-b8fb-8c78d9a04929/overview-brispot?orgId=1&theme=dark",
  "NDS": "/nds",
  "ESB": "https://thor.bri.co.id/d/ee57e589-c82e-4f7f-95a1-cab7cc1cd0e9/overview-esb-development-v2?orgId=1&theme=dark",
  "QLola": "https://thor.bri.co.id/d/daa98cb0-d76a-41a7-95c8-9fdf73732268/overview-qlola?orgId=1&theme=dark",
  "QCash": "/dashboard/overview-qcash-flow",
  "BRILINK": "https://thor.bri.co.id/d/a1b6f0ba-9cf0-444b-9caa-d141b835adb1/overview-brilink?orgId=1&theme=dark",
  "Merchant": "https://thor.bri.co.id/d/dbd2ff1d-9634-4161-8b9d-79e71f74fde6/overview-merchant?orgId=1&theme=dark"
};

// Dashboard time range configuration
// Note: External Grafana dashboards will have auto refresh enabled (5 seconds)
// Internal BRIMO dashboard will not have auto refresh
// Time range: Last 1 minute for all applications
const dashboardTimeConfig = {
  "BRIMO": {
    baseUrl: "/dashboard",
    isInternal: true,
    useTimeRange: false,
    defaultTimeRange: 1 // Last 1 minute
  },
  "BRISPOT": {
    baseUrl: "https://thor.bri.co.id/d/beb9e92b-16fc-438e-b8fb-8c78d9a04929/overview-brispot?theme=dark",
    orgId: "1",
    isInternal: false,
    useTimeRange: true,
    defaultTimeRange: 1 // Last 1 minute
  },
  "NDS": {
    baseUrl: "/nds",
    orgId: "1",
    isInternal: false,
    useTimeRange: true,
    defaultTimeRange: 1 // Last 1 minute
  },
  "ESB": {
    baseUrl: "https://thor.bri.co.id/d/ee57e589-c82e-4f7f-95a1-cab7cc1cd0e9/overview-esb-development-v2?theme=dark",
    orgId: "1",
    isInternal: false,
    useTimeRange: true,
    defaultTimeRange: 1 // Last 1 minute
  },
  "QLola": {
    baseUrl: "https://thor.bri.co.id/d/daa98cb0-d76a-41a7-95c8-9fdf73732268/overview-qlola?theme=dark",
    orgId: "1",
    isInternal: false,
    useTimeRange: true,
    defaultTimeRange: 1 // Last 1 minute
  },
  "QCash": {
    // baseUrl: "",
    baseUrl: "/dashboard/overview-qcash-flow",
    isInternal: true,
    useTimeRange: false,
    defaultTimeRange: 1 // Last 1 minute
  },
  "BRILINK": {
    // baseUrl: "",
    baseUrl: "https://thor.bri.co.id/d/a1b6f0ba-9cf0-444b-9caa-d141b835adb1/overview-brilink?theme=dark",
    orgId: "1",
    isInternal: false,
    useTimeRange: true,
    defaultTimeRange: 1 // Last 1 minute
  },
  "Merchant": {
    // baseUrl: "",
    baseUrl: "https://thor.bri.co.id/d/dbd2ff1d-9634-4161-8b9d-79e71f74fde6/overview-merchant?theme=dark",
    orgId: "1",
    isInternal: false,
    useTimeRange: true,
    defaultTimeRange: 1 // Last 1 minute
  }
};

// Interface for health history tracking
interface HealthHistory {
  [appName: string]: {
    current: number;
    previous: number | null;
    timestamp: number;
  };
}

// Interface for display app with multiple alerts from API
interface DisplayApp {
  name: string;
  health: number;
  icon: string;
  anomalies: number;
  errorRate: number;
  responseTime: number;
  alerts: {
    type: string;
    title: string;
    desc: string;
    time: string;
  }[];
  auditServer: {
    successRate: number;
    complianceScore: number;
    serverCount: number;
    totalServers: number;
    firstTimeAudit: string;
    relativeTime: string;
  };
}

const ApplicationCard = ({ app, healthHistory, getHealthTrend, getHealthChange }: {
  app: DisplayApp,
  healthHistory: HealthHistory,
  getHealthTrend: (appName: string) => 'up' | 'down' | 'stable' | null,
  getHealthChange: (appName: string) => number | null
}) => {
  // Get health trend and change from hook
  const healthTrend = getHealthTrend(app.name);
  const healthChange = getHealthChange(app.name);
  const appHistory = healthHistory[app.name];

  // State for alerts navigation (like AnomalyInsights)
  const [currentAlertIndex, setCurrentAlertIndex] = useState(0);

  // State for security audit section expansion
  const [isSecurityAuditExpanded, setIsSecurityAuditExpanded] = useState(true);

  // Debug: Log health trend information
  useEffect(() => {
    console.log(`App: ${app.name}`, {
      currentHealth: app.health,
      healthTrend,
      healthChange,
      appHistory
    });
  }, [app.name, app.health, healthTrend, healthChange, appHistory]);

  // Navigation functions (like AnomalyInsights)
  const nextAlert = () => {
    setCurrentAlertIndex((prev) =>
      prev + 1 >= app.alerts.length ? 0 : prev + 1
    );
  };

  const prevAlert = () => {
    setCurrentAlertIndex((prev) =>
      prev - 1 < 0 ? app.alerts.length - 1 : prev - 1
    );
  };

  // Get current alert
  const currentAlert = app.alerts[currentAlertIndex] || app.alerts[0];

  // Dashboard link handling
  const dashboardLink = dashboardLinks[app.name as keyof typeof dashboardLinks];
  const handleCardClick = () => {
    if (dashboardLink) {
      if (dashboardLink.startsWith('http')) {
        window.open(dashboardLink, '_blank');
      } else {
        window.location.href = dashboardLink;
      }
    }
  };

  // Reset alert index when app changes
  useEffect(() => {
    setCurrentAlertIndex(0);
  }, [app.name]);

  // Detect horizontal overflow for alerts container
  useEffect(() => {
    const container = document.querySelector(`[data-app="${app.name}"] .dashboard-app-alerts-container`);
    if (container) {
      const checkOverflow = () => {
        const hasOverflow = container.scrollWidth > container.clientWidth;
        container.classList.toggle('has-overflow', hasOverflow);
      };

      checkOverflow();
      window.addEventListener('resize', checkOverflow);
      return () => window.removeEventListener('resize', checkOverflow);
    }
  }, [app.name]);

  // Fungsi untuk mendapatkan warna berdasarkan tipe alert
  const getAlertColor = (type: string) => {
    switch (type) {
      case "critical":
        return "#d23636";
      case "warning":
        return "#ff802d";
      case "info":
        return "#1ED760";
      default:
        return "#1ED760";
    }
  };

  // Fungsi untuk mendapatkan icon berdasarkan tipe alert
  const getAlertIcon = (type: string) => {
    switch (type) {
      case "critical":
        return "▲";
      case "warning":
        return "!";
      case "info":
        return "•";
      default:
        return "•";
    }
  };

  // Get dashboard link for this application
  const dashboardLinkForGrafana = dashboardLinks[app.name as keyof typeof dashboardLinks];

  // Convert relative time to timestamp for query parameter (in milliseconds)
  const getTimestamp = () => {
    const now = new Date();
    const timestamp = now.getTime(); // Return milliseconds instead of seconds

    // Debug: Log timestamp calculation
    console.log(`⏰ Timestamp calculation for ${app.name}:`, {
      now: now.toISOString(),
      nowMillis: now.getTime(),
      timestamp: timestamp,
      timestampDate: new Date(timestamp).toISOString()
    });

    return timestamp;
  };

  // Get time range for Grafana based on application configuration (in milliseconds)
  // Returns time range for last 1 minute by default, rounded to nearest 30 seconds
  const getTimeRange = () => {
    const now = new Date();
    const dashboardConfig = dashboardTimeConfig[app.name as keyof typeof dashboardTimeConfig];

    // Use application-specific time range, default to 1 minute
    const timeRangeMinutes = dashboardConfig?.defaultTimeRange || 1;

    // Round current time to nearest 30 seconds
    const roundedNow = new Date(now);
    const seconds = roundedNow.getSeconds();
    const roundedSeconds = Math.floor(seconds / 60) * 60;
    roundedNow.setSeconds(roundedSeconds, 0); // Set seconds to rounded value and milliseconds to 0

    // Calculate time range ago from rounded time
    const timeAgo = new Date(roundedNow.getTime() - (timeRangeMinutes * 60 * 1000));

    // Debug: Log the time calculations
    console.log(`🕐 Time calculation for ${app.name}:`, {
      originalNow: now.toISOString(),
      roundedNow: roundedNow.toISOString(),
      timeAgo: timeAgo.toISOString(),
      timeRangeMinutes: timeRangeMinutes,
      originalSeconds: seconds,
      roundedSeconds: roundedSeconds,
      nowTimestamp: roundedNow.getTime(),
      timeAgoTimestamp: timeAgo.getTime(),
      nowUnix: roundedNow.getTime(), // Keep as milliseconds
      timeAgoUnix: timeAgo.getTime() // Keep as milliseconds
    });

    return {
      from: timeAgo.getTime(), // Return milliseconds
      to: roundedNow.getTime(), // Return milliseconds (rounded)
      time: `${timeAgo.toISOString()} to ${roundedNow.toISOString()}`,
      rangeMinutes: timeRangeMinutes
    };
  };

  // Function to handle card click with proper time range for Grafana
  // Includes auto refresh configuration (5 seconds) for external Grafana dashboards
  const handleCardClickForGrafana = () => {
    if (dashboardLinkForGrafana) {
      try {
        // Get dashboard configuration for this app
        const dashboardConfig = dashboardTimeConfig[app.name as keyof typeof dashboardTimeConfig];

        if (dashboardConfig) {
          // Use dashboard configuration if available
          const timestamp = getTimestamp();
          const timeRange = getTimeRange();
          const url = new URL(dashboardConfig.baseUrl);

          // Add source tracking parameter
          url.searchParams.set('timestamp', timestamp.toString());
          url.searchParams.set('source', 'overview-dashboard');

          // Add time range parameters for Grafana dashboard
          // These parameters will set the time range in Grafana
          url.searchParams.set('from', timeRange.from.toString());      // Start time (Unix timestamp)
          url.searchParams.set('to', timeRange.to.toString());          // End time (Unix timestamp)
          url.searchParams.set('time', timeRange.time);                 // Human readable time range

          // Validate timestamps before sending
          const fromDate = new Date(timeRange.from);
          const toDate = new Date(timeRange.to);
          const currentDate = new Date();

          // Check if timestamps are reasonable (not in 1970s or future)
          if (fromDate.getFullYear() < 2020 || toDate.getFullYear() < 2020) {
            console.error(`❌ Invalid timestamp detected for ${app.name}:`, {
              from: timeRange.from,
              fromDate: fromDate.toISOString(),
              to: timeRange.to,
              toDate: toDate.toISOString(),
              currentDate: currentDate.toISOString()
            });

            // Use fallback: current time - 1 minute to current time
            const fallbackFrom = currentDate.getTime() - (1 * 60 * 1000); // Keep as milliseconds
            const fallbackTo = currentDate.getTime(); // Keep as milliseconds

            url.searchParams.set('from', fallbackFrom.toString());
            url.searchParams.set('to', fallbackTo.toString());
            url.searchParams.set('time', `${new Date(fallbackFrom).toISOString()} to ${new Date(fallbackTo).toISOString()}`);

            console.log(`🔄 Using fallback timestamps for ${app.name}:`, {
              from: fallbackFrom,
              to: fallbackTo,
              fromDate: new Date(fallbackFrom).toISOString(),
              toDate: new Date(fallbackTo).toISOString()
            });
          }

          // Add app-specific parameters
          if ('orgId' in dashboardConfig && dashboardConfig.orgId) {
            url.searchParams.set('orgId', dashboardConfig.orgId);
          }

          // Log the complete URL with all parameters for debugging
          console.log(`🚀 Opening Grafana dashboard for ${app.name}:`);
          console.log(`   📅 Time Range: ${timeRange.rangeMinutes} minutes`);
          console.log(`   ⏰ From: ${new Date(timeRange.from).toLocaleString()}`);
          console.log(`   ⏰ To: ${new Date(timeRange.to).toLocaleString()}`);
          console.log(`   🔄 Auto Refresh: 5 seconds`);
          console.log(`   🔗 URL: ${url.toString()}`);
          console.log(`   📊 Parameters:`, {
            from: timeRange.from,
            to: timeRange.to,
            time: timeRange.time,
            // refresh: '5s',
            source: 'overview-dashboard',
            timestamp: timestamp,
            orgId: 'orgId' in dashboardConfig ? dashboardConfig.orgId : 'not set'
          });

          window.open(url.toString(), '_blank', 'noopener,noreferrer');
        } else {
          // Fallback: use simple timestamp approach
          if (dashboardLinkForGrafana.startsWith('http')) {
            const url = new URL(dashboardLinkForGrafana);
            const timeRange = getTimeRange();

            // Validate timestamps before sending
            const fromDate = new Date(timeRange.from);
            const toDate = new Date(timeRange.to);
            const currentDate = new Date();

            let finalFrom = timeRange.from;
            let finalTo = timeRange.to;
            let finalTime = timeRange.time;

            // Check if timestamps are reasonable (not in 1970s or future)
            if (fromDate.getFullYear() < 2020 || toDate.getFullYear() < 2020) {
              console.error(`❌ Invalid timestamp in fallback for ${app.name}:`, {
                from: timeRange.from,
                fromDate: fromDate.toISOString(),
                to: timeRange.to,
                toDate: toDate.toISOString()
              });

              // Use fallback: current time - 1 minute to current time
              finalFrom = currentDate.getTime() - (1 * 60 * 1000); // Keep as milliseconds
              finalTo = currentDate.getTime(); // Keep as milliseconds
              finalTime = `${new Date(finalFrom).toISOString()} to ${new Date(finalTo).toISOString()}`;
            }

            url.searchParams.set('timestamp', getTimestamp().toString());
            url.searchParams.set('source', 'overview-dashboard');
            url.searchParams.set('from', finalFrom.toString());
            url.searchParams.set('to', finalTo.toString());
            url.searchParams.set('time', finalTime);
            // url.searchParams.set('refresh', '5s');                        // Auto refresh every 5 seconds

            console.log(`🔄 Fallback: Opening Grafana dashboard for ${app.name} with time range:`, {
              from: new Date(finalFrom).toLocaleString(),
              to: new Date(finalTo).toLocaleString(),
              rangeMinutes: timeRange.rangeMinutes,
              url: url.toString()
            });

            window.open(url.toString(), '_blank', 'noopener,noreferrer');
          } else {
            const url = new URL(dashboardLinkForGrafana, window.location.origin);
            const timeRange = getTimeRange();

            // Validate timestamps before sending
            const fromDate = new Date(timeRange.from);
            const toDate = new Date(timeRange.to);
            const currentDate = new Date();

            let finalFrom = timeRange.from;
            let finalTo = timeRange.to;
            let finalTime = timeRange.time;

            // Check if timestamps are reasonable (not in 1970s or future)
            if (fromDate.getFullYear() < 2020 || toDate.getFullYear() < 2020) {
              console.error(`❌ Invalid timestamp in fallback for ${app.name}:`, {
                from: timeRange.from,
                fromDate: fromDate.toISOString(),
                to: timeRange.to,
                toDate: toDate.toISOString()
              });

              // Use fallback: current time - 1 minute to current time
              finalFrom = currentDate.getTime() - (1 * 60 * 1000); // Keep as milliseconds
              finalTo = currentDate.getTime(); // Keep as milliseconds
              finalTime = `${new Date(finalFrom).toISOString()} to ${new Date(finalTo).toISOString()}`;
            }

            url.searchParams.set('timestamp', getTimestamp().toString());
            url.searchParams.set('source', 'overview-dashboard');
            url.searchParams.set('from', finalFrom.toString());
            url.searchParams.set('to', finalTo.toString());
            url.searchParams.set('time', finalTime);
            // url.searchParams.set('refresh', '5s');                        // Auto refresh every 5 seconds

            console.log(`🔄 Fallback: Navigating to internal dashboard for ${app.name} with time range:`, {
              from: new Date(finalFrom).toLocaleString(),
              to: new Date(finalTo).toLocaleString(),
              rangeMinutes: timeRange.rangeMinutes,
              url: url.toString()
            });

            window.location.href = url.toString();
          }
        }
      } catch (error) {
        console.error('Error navigating to dashboard:', error);
        // Fallback: try to navigate without timestamp
        if (dashboardLinkForGrafana.startsWith('http')) {
          const url = new URL(dashboardLinkForGrafana);
          window.open(url.toString(), '_blank', 'noopener,noreferrer');
        } else {
          const url = new URL(dashboardLinkForGrafana, window.location.origin);
          window.location.href = url.toString();
        }
      }
    }
  };

  // Smart click handler that chooses the right function based on dashboard type
  const handleSmartCardClick = () => {
    const dashboardConfig = dashboardTimeConfig[app.name as keyof typeof dashboardTimeConfig];

    console.log(`🎯 Card clicked for ${app.name}:`, {
      isInternal: dashboardConfig?.isInternal || false,
      useTimeRange: dashboardConfig?.useTimeRange || false,
      defaultTimeRange: dashboardConfig?.defaultTimeRange || 60
    });

    if (dashboardConfig && dashboardConfig.isInternal) {
      // Internal dashboard (BRIMO) - use simple navigation
      console.log(`🏠 Using internal navigation for ${app.name}`);
      handleCardClick();
    } else {
      // External Grafana dashboard - use time range navigation
      console.log(`🌐 Using Grafana navigation with time range for ${app.name}`);
      handleCardClickForGrafana();
    }
  };

  // New function to handle click on Security Audit section
  const handleAuditClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent the parent card's click handler from firing
    const auditPagePath = `/dashboard/audit?application=${encodeURIComponent(app.name)}`;
    console.log(`Navigating to Security Audit Detail for ${app.name}: ${auditPagePath}`);
    window.location.href = auditPagePath;
  };

  return (
    <div className="dashboard-app-card">
      <div className="dashboard-app-header">
        <div className="dashboard-app-progress">
          <svg width="100" height="100">
            <circle
              cx="50"
              cy="50"
              r="42"
              stroke={getAlertColor(app.alerts[0]?.type || "info")}
              strokeWidth="12"
              fill="none"
              opacity="0.3"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              stroke={getAlertColor(app.alerts[0]?.type || "info")}
              strokeWidth="12"
              fill="none"
              strokeDasharray={2 * Math.PI * 42}
              strokeDashoffset={2 * Math.PI * 42 * (1 - (isNaN(app.health) ? 0 : app.health / 100))}
              strokeLinecap="round"
            />
          </svg>
          <div className="dashboard-app-progress-logo-wrapper">
            <img
              src={app.icon}
              alt={app.name}
              className="dashboard-app-progress-logo"
            />
          </div>
        </div>
        <div>
          <div className="dashboard-app-name">{app.name}</div>
          <div
            className={`dashboard-app-health ${app.alerts[0]?.type === "warning"
              ? "dashboard-app-health-warning"
              : app.alerts[0]?.type === "critical"
                ? "dashboard-app-health-critical"
                : "dashboard-app-health-normal"
              }`}
          >
            {app.health.toFixed(2)}%
          </div>
          <div className={`dashboard-app-health-label ${healthTrend === 'up' ? 'dashboard-app-health-up' : healthTrend === 'down' ? 'dashboard-app-health-down' : ''}`}>
            {healthTrend === 'up' && <span className="health-change-up">↑</span>}
            {healthTrend === 'down' && <span className="health-change-down">↓</span>}
            {healthTrend === 'stable' && <span className="health-change-stable">System Health</span>}
          </div>
          {healthChange !== null && (
            <div className="dashboard-app-health-change">
              {healthTrend === 'up' && <span className="health-change-up">+{healthChange.toFixed(2)}%</span>}
              {healthTrend === 'down' && <span className="health-change-down">-{Math.abs(healthChange).toFixed(2)}%</span>}
            </div>
          )}
        </div>
      </div>
      <div className="dashboard-app-metrics">
        <div className="dashboard-app-metric">
          <div className="dashboard-app-metric-label">Highlighted Anomalies</div>
          <div className="dashboard-app-metric-value">{app.anomalies}</div>
        </div>
        <div className="dashboard-app-metric">
          <div className="dashboard-app-metric-label">Error Rate Services</div>
          <div className="dashboard-app-metric-value">
            {app.errorRate === 0 ? '0.000' : app.errorRate}%
          </div>
        </div>
        <div className="dashboard-app-metric">
          <div className="dashboard-app-metric-label">Avg Response Time Critical</div>
          <div className={`dashboard-app-metric-value ${app.responseTime === 0 ? 'response-time-zero' : 'response-time-active'}`}>
            {app.responseTime}ms
          </div>
        </div>
      </div>
      <div className="dashboard-app-divider"></div>
      {/* Alerts Section with Navigation (like AnomalyInsights) */}
      <div className="dashboard-app-alert-section">
        {/* Always Expanded Content */}
        <div className="dashboard-app-alert-content expanded">
          {/* Latest Alerts Header with Navigation */}
          <div className="dashboard-app-latest-alerts-header">
            <div className="dashboard-app-latest-alerts-title">Latest Alerts ({app.alerts.length})</div>

            {/* Navigation Controls - positioned to the right of title */}
            {app.alerts.length > 1 && (
              <div className="dashboard-app-alerts-navigation">
                <button
                  className="nav-arrow prev-arrow"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevAlert();
                  }}
                  disabled={app.alerts.length <= 1}
                >
                  ‹
                </button>
                <button
                  className="nav-arrow next-arrow"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextAlert();
                  }}
                  disabled={app.alerts.length <= 1}
                >
                  ›
                </button>
              </div>
            )}
          </div>

          {/* Current Alert Display */}
          <div className="dashboard-app-alerts-container">
            <div className="dashboard-app-alert-current">
              <div
                className={`dashboard-app-alert-box ${currentAlert.type === "warning" ? "dashboard-app-alert-box-warning" : currentAlert.type === "info" ? "dashboard-app-alert-box-info" : "dashboard-app-alert-box-critical"}`}
              >
                <div className="dashboard-app-alert-head">
                  {currentAlert.type === "warning" && (
                    <span className="dashboard-app-alert-warning-tag">WARNING</span>
                  )}
                  {currentAlert.type === "info" && (
                    <span className="dashboard-app-alert-info-tag">INFO</span>
                  )}
                  {currentAlert.type === "critical" && (
                    <span className="dashboard-app-alert-critical-tag">CRITICAL</span>
                  )}
                  {currentAlert.title}
                </div>
                <div className="dashboard-app-alert-desc">{currentAlert.desc}</div>
                <div className="dashboard-app-alert-time">{currentAlert.time}</div>
              </div>
            </div>
          </div>

          {/* Alert Counter (like AnomalyInsights) */}
          {app.alerts.length >= 1 ? (
            <div className="dashboard-app-alerts-counter">
              <span className="alert-count">
                Showing {currentAlertIndex + 1} of {app.alerts.length} alerts
              </span>
            </div>
          ) : app.alerts.length === 0 ? (
            <div className="dashboard-app-alerts-counter">
              <span className="alert-count">
                0 anomalies
              </span>
            </div>
          ) : null}
        </div>

        {/* Audit Server Section */}
        <div
          className="dashboard-app-audit-section"
          onClick={handleAuditClick} // Attach the new click handler here
        >
          <div className="dashboard-app-audit-header">
            <div className="dashboard-app-audit-header-left">
              <span className="dashboard-app-audit-shield-icon">🛡️</span>
              <span className="dashboard-app-audit-title-text">Security Audit</span>
            </div>

            {/* Expand/Collapse Toggle Button for Security Audit */}
            <button
              className="dashboard-app-audit-toggle"
              onClick={(e) => {
                e.stopPropagation();
                setIsSecurityAuditExpanded(!isSecurityAuditExpanded);
              }}
              title={isSecurityAuditExpanded ? "Collapse security audit" : "Expand security audit"}
            >
              {isSecurityAuditExpanded ? "▲" : "▶"}
            </button>
          </div>

          {/* Expandable Security Audit Content */}
          <div className={`dashboard-app-audit-content ${isSecurityAuditExpanded ? 'expanded' : 'collapsed'}`}>
            <div className="dashboard-app-audit-box">
              <div className="dashboard-app-audit-metrics">
                <div className="dashboard-app-audit-metric">
                  <div className="dashboard-app-audit-metric-label">Perc. Audit Server</div>
                  <div className={`dashboard-app-audit-metric-value ${(app.auditServer.successRate) < 90
                    ? 'success-rate-orange'
                    : (app.auditServer.successRate) >= 90
                      ? 'success-rate-green'
                      : ''
                    }`}>
                    {(app.auditServer.successRate).toFixed(2)}%
                  </div>
                </div>
                <div className="dashboard-app-audit-metric">
                  <div className="dashboard-app-audit-metric-label">Avg Compliance Score</div>
                  <div className={`dashboard-app-audit-metric-value ${(app.auditServer.complianceScore) < 90
                    ? 'success-rate-orange'
                    : (app.auditServer.complianceScore) >= 90
                      ? 'success-rate-green'
                      : ''
                    }`}>{app.auditServer.complianceScore.toFixed(2)}</div>
                </div>
              </div>
              <div className="dashboard-app-audit-metric-content">
                <div className="dashboard-app-audit-summary">
                  {app.auditServer.serverCount}/{app.auditServer.totalServers}
                </div>
              </div>
              <div className="dashboard-app-audit-progress-container">
                <div className="dashboard-app-audit-progress-bar">
                  <div
                    className={`dashboard-app-audit-progress-fill ${(app.auditServer.successRate) < 90
                      ? 'success-rate-orange'
                      : (app.auditServer.successRate) >= 90
                        ? 'success-rate-green'
                        : ''
                      }`}
                    style={{
                      width: `${(app.auditServer.serverCount / app.auditServer.totalServers) * 100}%`
                    }}
                  ></div>
                </div>
              </div>
              <div className="dashboard-app-audit-last-audit">
                Last audit: {app.auditServer.relativeTime}
              </div>
            </div>
          </div>
        </div>


        {dashboardLink && (
          // <div className="dashboard-app-link-hint">
          <div
            className={`dashboard-app-link-hint ${app.name === 'QCash' ? 'disabled' : dashboardLink ? 'clickable' : ''}`}
            onClick={app.name === 'QCash' ? undefined : handleSmartCardClick}
            data-app={app.name}
            style={app.name === 'QCash' ? { opacity: 0.5, cursor: 'not-allowed', pointerEvents: 'none' } : undefined}
          >
            <span>🔗</span> Click to view detailed dashboard
          </div>
        )}
      </div>
    </div>
  );
};

export default function DashboardOverviewAllApplication() {
  // Auto refresh interval (seconds) selectable via dropdown
  const [selectedIntervalSeconds, setSelectedIntervalSeconds] = useState<number>(20);
  const { applications, loading, error, nextRefreshTime, manualRefresh, intervalSeconds } = useOverviewAllApplicationRoundTime(true, selectedIntervalSeconds);
  const [showAutoRefreshDropdown, setShowAutoRefreshDropdown] = useState<boolean>(true);
  const lastSoundTimeRef = useRef<number>(0);

  // Sound alert state
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(false);

  // Function to play synthetic beep sound
  const playBeep = useCallback(() => {
    if (typeof window === 'undefined') return;

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(300, audioContext.currentTime);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start(audioContext.currentTime);
    gainNode.gain.setValueAtTime(1, audioContext.currentTime); // Start at full volume
    oscillator.stop(audioContext.currentTime + 0.5);

    // Crucial: close the context to release hardware resources and prevent overlap/noise issues
    setTimeout(() => {
      audioContext.close().catch(() => { });
    }, 600);
  }, []);

  // Function to play beep multiple times with throttling
  const triggerBeep = useCallback((times: number) => {
    const now = Date.now();
    // Prevent triggering another beep sequence if one is already in progress or just finished (3 seconds)
    if (now - lastSoundTimeRef.current < 4000) return;

    lastSoundTimeRef.current = now;
    for (let b = 0; b < times; b++) {
      timer(b * 1000).subscribe(() => playBeep());
    }
  }, [playBeep]);

  // Filter state
  const [selectedApps, setSelectedApps] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [hasInitializedFilter, setHasInitializedFilter] = useState(false);

  // Initialize selected apps when applications are loaded
  useEffect(() => {
    if (applications.length > 0 && !hasInitializedFilter) {
      try {
        if (typeof window !== 'undefined') {
          const storedFilter = localStorage.getItem('ov_selectedAppsFilter');
          if (storedFilter) {
            setSelectedApps(JSON.parse(storedFilter));
          } else {
            setSelectedApps(applications.map(app => app.name));
          }
        }
      } catch (e) {
        setSelectedApps(applications.map(app => app.name));
      }
      setHasInitializedFilter(true);
    }
  }, [applications, hasInitializedFilter]);

  const toggleAppSelection = (appName: string) => {
    setSelectedApps(prev => {
      let nextState;
      if (prev.includes(appName)) {
        nextState = prev.filter(name => name !== appName);
      } else {
        nextState = [...prev, appName];
      }
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ov_selectedAppsFilter', JSON.stringify(nextState));
        }
      } catch (e) { }
      return nextState;
    });
  };

  // Close filter dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.application-filter-wrapper')) {
        setIsFilterOpen(false);
      }
    };

    if (isFilterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isFilterOpen]);

  const apps = applications.filter(app => !hasInitializedFilter || selectedApps.includes(app.name));

  // Debug: Log raw API data
  useEffect(() => {
    console.log('🔍 Raw API Data:', applications);
    const brimoApp = applications.find(app => app.name === 'BRIMO');
    if (brimoApp) {
      console.log('🔍 BRIMO Raw Data:', brimoApp);
      console.log('🔍 BRIMO Health Value:', brimoApp.health);
      console.log('🔍 BRIMO Health Type:', typeof brimoApp.health);
      console.log('🔍 BRIMO Health toFixed(2):', brimoApp.health.toFixed(2));
    }
  }, [applications]);

  // Load persisted selected interval on mount
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const persisted = localStorage.getItem('ov_selectedIntervalSeconds');
        if (persisted) {
          const parsed = parseInt(persisted, 10);
          const allowed = [10, 20, 30, 60];
          if (allowed.includes(parsed)) {
            setSelectedIntervalSeconds(parsed);
          }
        }
      }
    } catch (_) { }
  }, []);

  // Persist selected interval on change
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ov_selectedIntervalSeconds', String(selectedIntervalSeconds));
      }
    } catch (_) { }
  }, [selectedIntervalSeconds]);

  // Audio setup and local storage
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('ov_soundEnabled');
        if (stored !== null) {
          setIsSoundEnabled(JSON.parse(stored));
        }
      }
    } catch (e) { }
  }, []);

  const toggleSound = () => {
    setIsSoundEnabled(prev => {
      const nextState = !prev;
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ov_soundEnabled', JSON.stringify(nextState));
        }
      } catch (e) { }
      return nextState;
    });
  };

  // Fetch global setting for showing auto refresh dropdown
  useEffect(() => {
    const fetchSetting = async () => {
      try {
        const response = await GetSetting();
        if (response?.data?.show_auto_refresh_dropdown !== undefined) {
          setShowAutoRefreshDropdown(response.data.show_auto_refresh_dropdown);
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('ov_showAutoRefreshDropdown', JSON.stringify(response.data.show_auto_refresh_dropdown));
            }
          } catch (_) { }
        }
        if (response?.data?.default_auto_refresh_seconds !== undefined) {
          const allowed = [10, 20, 30, 60];
          const def = Number(response.data.default_auto_refresh_seconds);
          if (allowed.includes(def)) {
            // Only apply default when dropdown is globally hidden or when no user preference is set
            const persisted = typeof window !== 'undefined' ? localStorage.getItem('ov_selectedIntervalSeconds') : null;
            if (!persisted || !allowed.includes(parseInt(persisted, 10))) {
              setSelectedIntervalSeconds(def);
              try {
                if (typeof window !== 'undefined') {
                  localStorage.setItem('ov_selectedIntervalSeconds', String(def));
                }
              } catch (_) { }
            }
          }
        }
      } catch (e) {
        // fallback to localStorage if API fails
        try {
          const persisted = typeof window !== 'undefined' ? localStorage.getItem('ov_showAutoRefreshDropdown') : null;
          if (persisted !== null) {
            setShowAutoRefreshDropdown(JSON.parse(persisted));
          }
        } catch (_) { }
      }
    };
    fetchSetting();
  }, []);

  // Transform API data to ensure it has the correct structure for display
  const transformedApps: DisplayApp[] = apps.map(app => {
    // Ensure alerts array exists and has the correct structure
    let alerts = app.alerts || [];

    // If no alerts from API, create a fallback alert
    if (alerts.length === 0) {
      alerts = [{
        type: "info",
        title: "System Status",
        desc: `${app.name} is currently operational with ${app.health.toFixed(2)}% health score.`,
        time: "just now"
      }];
    }

    // Use audit server data from API if available, otherwise use defaults
    const auditServer = app.auditServer ? {
      successRate: app.auditServer.successRate || 0,
      complianceScore: app.auditServer.complianceScore || 0,
      serverCount: app.auditServer.serverCount || 0,
      totalServers: app.auditServer.totalServers || 0,
      firstTimeAudit: app.auditServer.firstTimeAudit || "5 hours ago",
      relativeTime: app.auditServer.relativeTime || "5 hours ago"
    } : {
      successRate: app.name === "BRIMO" ? 99.85 : app.name === "BRISPOT" ? 98.92 : app.name === "NDS" ? 97.45 : app.name === "ESB" ? 96.78 : 95.92,
      complianceScore: app.name === "BRIMO" ? 94.67 : app.name === "BRISPOT" ? 91.23 : app.name === "NDS" ? 88.45 : app.name === "ESB" ? 85.92 : 84.23,
      serverCount: app.name === "BRIMO" ? 156 : app.name === "BRISPOT" ? 89 : app.name === "NDS" ? 67 : app.name === "ESB" ? 43 : 38,
      totalServers: app.name === "BRIMO" ? 174 : app.name === "BRISPOT" ? 98 : app.name === "NDS" ? 74 : app.name === "ESB" ? 48 : 42,
      firstTimeAudit: "5 hours ago",
      relativeTime: "5 hours ago"
    };

    return {
      ...app,
      alerts,
      auditServer
    };
  });

  // Determine if there's any critical alert in the currently displayed apps
  const hasCriticalAlert = transformedApps.some(app =>
    app.alerts?.some(alert => alert.type === "critical")
  );

  // Play sound when applications refresh and there is a critical alert
  useEffect(() => {
    if (isSoundEnabled && hasCriticalAlert) {
      console.log('🔔 Critical Alert Detected! Triggering alert sound...');
      triggerBeep(3);
    }
  }, [applications, isSoundEnabled, hasCriticalAlert, triggerBeep]);

  // Use custom hook for health history management
  const { healthHistory, getHealthTrend, getHealthChange, lastUpdate } = useHealthHistory(
    transformedApps.map(app => ({ name: app.name, health: app.health })),
    1 // Update every 30 seconds for testing (change to 5 for production)
  );

  // Debug: Log health history updates
  useEffect(() => {
    console.log('Health History Updated:', healthHistory);
    console.log('Last Update:', new Date(lastUpdate).toLocaleTimeString());
  }, [healthHistory, lastUpdate]);

  return (
    <div className="dashboard-overview-bg">
      <div className="dashboard-panel">
        <h1 className="dashboard-title">Application Status</h1>
        <div className="dashboard-desc">
          Real-time monitoring of BRIMO, BRILINK, BRISPOT, NDS, ESB, and QLola applications with health metrics and performance indicators.
          Health trends update every {intervalSeconds} second{intervalSeconds !== 1 ? 's' : ''} to show system performance changes.
          {loading && <span style={{ color: '#ff802d' }}> • Loading data...</span>}
          {error && <span style={{ color: '#d23636' }}> • Data unavailable</span>}
        </div>
        {/* Controls Container for Auto Refresh and Filter */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 12, position: 'relative', zIndex: 100 }}>
          {/* Left Controls: Interval and Sound Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* Auto Refresh Interval Selector (visibility controlled by global setting) */}
            {showAutoRefreshDropdown ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: '#9AA0A6' }}>Auto refresh interval:</span>
                <select
                  value={selectedIntervalSeconds}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setSelectedIntervalSeconds(next);
                    try {
                      if (typeof window !== 'undefined') {
                        localStorage.setItem('ov_selectedIntervalSeconds', String(next));
                      }
                    } catch (_) { }
                  }}
                  style={{ background: '#0E102B', color: '#E8EAED', border: '1px solid #2C2F48', borderRadius: 6, padding: '6px 8px' }}
                >
                  <option value={10}>10s</option>
                  <option value={20}>20s</option>
                  <option value={30}>30s</option>
                  <option value={60}>60s</option>
                </select>
                <span style={{ color: '#5F6368', fontSize: 12 }}>Next: {nextRefreshTime}</span>
              </div>
            ) : <div></div>}

            {/* Sound Toggle Button */}
            <button
              onClick={toggleSound}
              style={{
                background: isSoundEnabled ? '#2C2F48' : '#0E102B',
                border: '1px solid #2C2F48',
                color: isSoundEnabled ? '#1ED760' : '#9AA0A6',
                padding: '6px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                fontWeight: 600,
                transition: 'all 0.2s ease',
              }}
              title={isSoundEnabled ? "Disable alert sound" : "Enable alert sound for critical anomalies"}
            >
              <span style={{ fontSize: '16px' }}>{isSoundEnabled ? '🔊' : '🔇'}</span>
              <span>Alert Sound: {isSoundEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="application-filter-wrapper">
            <button
              className="application-filter-button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
            >
              Application <span className="filter-icon">{isFilterOpen ? '▲' : '▼'}</span>
            </button>
            {isFilterOpen && (
              <div className="application-filter-menu">
                {applications.map(app => (
                  <label key={app.name} className="application-filter-item">
                    <input
                      type="checkbox"
                      checked={selectedApps.includes(app.name)}
                      onChange={() => toggleAppSelection(app.name)}
                    />
                    {app.name}
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="dashboard-apps-row">
          {transformedApps.map((app) => (
            <ApplicationCard
              key={app.name}
              app={app}
              healthHistory={healthHistory}
              getHealthTrend={getHealthTrend}
              getHealthChange={getHealthChange}
            />
          ))}
        </div>
      </div>
    </div>
  );
}