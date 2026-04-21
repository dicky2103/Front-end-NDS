"use client"

import React, { useState, useEffect } from "react";
import "./anomaly-insights.css";
import { get } from "@/common/api";

export interface AnomalyCard {
  id: string;
  timestamp: string;
  application: string;
  status: "resolving" | "resolved";
  statusText: string;
  title: string;
  description: string;
  duration: string;
  action: string;
  severity: "RESOLVING" | "RESOLVED";
  progress: number;
  not_audit: number; // Match backend field name
  total_host: number; // Match backend field name
  total_host_progress: number; // Match backend field name
  avg_score: number; // Match backend field name
  first_time_audit: string; // Match backend field name
}

interface AnomalyInsightsResponse {
  success: boolean;
  message: string;
  data: AnomalyCard[];
  total: number;
}

const AnomalyCard: React.FC<{ anomaly: AnomalyCard }> = ({ anomaly }) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "resolved":
        return "✔";
      case "resolving":
        return "⟳";
      default:
        return "•";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "resolved":
        return "#1ED760";
      case "resolving":
        return "#2b67d8";
      default:
        return "#4A90E2";
    }
  };

  const getApplicationColor = (app: string) => {
    switch (app.toUpperCase()) {
      case "BRIMO":
        return "#4A90E2";
      case "NDS":
        return "#1ED760";
      case "BRISPOT":
        return "#ff802d";
      case "ESB":
        return "#9c27b0";
      default:
        return "#4A90E2";
    }
  };

  // Get application logo path
  const getApplicationLogo = (app: string) => {
    switch (app.toUpperCase()) {
      case "BRIMO":
        return "/assets/logo-brimo.png";
      case "NDS":
        return "/assets/logo-nds.png";
      case "BRISPOT":
        return "/assets/logo-brispot.png";
      case "ESB":
        return "/assets/logo-esb.png";
      default:
        return "/assets/logo-brimo.png";
    }
  };

  // Get card background color based on status
  const getCardBackgroundColor = (status: string) => {
    switch (status) {
      case "resolved":
        return "rgba(30, 215, 96, 0.1)"; // Light green background for resolved
      case "resolving":
        return "rgba(43, 103, 216, 0.1)"; // Light blue background for resolving
      default:
        return "rgba(74, 144, 226, 0.1)"; // Light blue default
    }
  };

  // Get card border color based on status
  const getCardBorderColor = (status: string) => {
    switch (status) {
      case "resolved":
        return "rgba(30, 215, 96, 0.3)"; // Semi-transparent green border
      case "resolving":
        return "rgba(43, 103, 216, 0.3)"; // Semi-transparent blue border
      default:
        return "rgba(74, 144, 226, 0.3)"; // Semi-transparent blue border
    }
  };

  return (
    <div 
      className="anomaly-card"
      data-status={anomaly.status}
      style={{
        backgroundColor: getCardBackgroundColor(anomaly.status),
        border: `1px solid ${getCardBorderColor(anomaly.status)}`,
        borderLeft: `4px solid ${getStatusColor(anomaly.status)}` // Use status for border left
      }}
    >
      <div className="anomaly-header">
        <div 
          className="anomaly-status-indicator"
          style={{ backgroundColor: getStatusColor(anomaly.status) }}
        >
          {getStatusIcon(anomaly.status)}
        </div>
        <div className="anomaly-status-text">{anomaly.statusText}</div>
        <div 
          className="anomaly-application-badge"
        >
          <img src={getApplicationLogo(anomaly.application)} alt={anomaly.application} className="application-logo" />
        </div>
      </div>
      
      <div className="anomaly-content">
        <h3 className="anomaly-title">{anomaly.title}</h3>
        <p className="anomaly-description">{anomaly.description}</p>
      </div>
      
      <div className="anomaly-footer">
        <div className="anomaly-meta">
          <span className="anomaly-duration">{anomaly.duration}</span>
          <span className="anomaly-action">{anomaly.action}</span>
        </div>
        <div 
          className="anomaly-severity-badge"
          style={{ backgroundColor: getStatusColor(anomaly.status) }} // Use status for badge
        >
          {anomaly.severity}
        </div>
      </div>
    </div>
  );
};

const AnomalyInsights: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [anomalyData, setAnomalyData] = useState<AnomalyCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const cardsPerView = 3; // Fixed: selalu 3 cards per page
  const totalCards = anomalyData.length;

  // Fetch data from API
  useEffect(() => {
    const fetchAnomalyInsights = async () => {
      try {
        setLoading(true);
        setError(null);
        
        console.log('🔍 Starting anomaly insights fetch...');
        console.log('📍 Endpoint: overview/anomaly-insights');
        console.log('🔑 Auth required: true');
        
        // Check if token exists
        const token = localStorage.getItem('token');
        console.log('🎫 Token available:', !!token);
        
        const response = await get('overview/anomaly-insights', {
          withAuth: true,
        });
        
        console.log('📡 API Response:', response);
        console.log('✅ Valid:', response.valid);
        console.log('📊 Data type:', typeof response.data);
        console.log('📊 Data:', response.data);
        console.log('🔍 Response keys:', Object.keys(response));
        console.log('🔍 Response.data keys:', response.data ? Object.keys(response.data) : 'No data');
        
        if (response.valid && response.data) {
          console.log('🎯 Processing valid response...');
          
          // Handle different response structures
          let actualData: any[] = [];
          
          if (Array.isArray(response.data)) {
            // Direct array
            console.log('📋 Data is direct array, length:', response.data.length);
            actualData = response.data;
          } else if ((response.data as any).data && Array.isArray((response.data as any).data)) {
            // Nested data array
            console.log('📋 Data has nested data array, length:', (response.data as any).data.length);
            actualData = (response.data as any).data;
          } else if ((response.data as any).success && (response.data as any).data) {
            // Backend response structure
            console.log('📋 Data has backend structure, length:', (response.data as any).data.length);
            actualData = (response.data as any).data;
          } else {
            console.error('❌ Invalid data structure:', response.data);
            setError('Invalid data structure received');
            return;
          }
          
          // Transform data to match frontend interface
          const transformedData = actualData.map((item: any) => ({
            ...item,
            statusText: item.statusText || `Status: ${item.status}`, // Provide default statusText
            timestamp: new Date(item.timestamp).toLocaleString(), // Convert timestamp to readable format
            first_time_audit: new Date(item.first_time_audit).toLocaleString() // Convert audit time
          }));
          
          console.log('🔄 Transformed data:', transformedData);
          setAnomalyData(transformedData as AnomalyCard[]);
        } else {
          console.log('❌ API returned error:', response.message);
          setError(response.message || 'Failed to fetch data');
        }
      } catch (err) {
        console.error('💥 Fetch error:', err);
        console.error('💥 Error type:', typeof err);
        console.error('💥 Error message:', err instanceof Error ? err.message : 'Unknown error');
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
        console.log('🏁 Fetch completed');
      }
    };

    fetchAnomalyInsights();
  }, []);

  // Calculate anomaly statistics
  const resolvingCount = anomalyData.filter(a => a.status === 'resolving').length;
  const resolvedCount = anomalyData.filter(a => a.status === 'resolved').length;

  const nextCards = () => {
    setCurrentIndex((prev) => 
      prev + cardsPerView >= totalCards ? 0 : prev + cardsPerView
    );
  };

  const prevCards = () => {
    setCurrentIndex((prev) => 
      prev - cardsPerView < 0 ? Math.max(0, totalCards - cardsPerView) : prev - cardsPerView
    );
  };

  const visibleCards = anomalyData.slice(currentIndex, currentIndex + cardsPerView);

  // Jika semua data bisa ditampilkan dalam satu halaman, hide navigation
  const shouldShowNavigation = totalCards > cardsPerView;

  if (loading) {
    return (
      <div className="anomaly-insights-panel">
        <div className="anomaly-insights-header">
          <h2 className="anomaly-insights-title">Anomaly Insights</h2>
        </div>
        <div style={{ textAlign: 'center', padding: '40px', color: '#B0B8D1' }}>
          Loading anomaly insights...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="anomaly-insights-panel">
        <div className="anomaly-insights-header">
          <h2 className="anomaly-insights-title">Anomaly Insights</h2>
        </div>
        <div style={{ textAlign: 'center', padding: '40px', color: '#d23636' }}>
          <div style={{ marginBottom: '16px' }}>
            <strong>Error: {error}</strong>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="anomaly-insights-panel">
      <div className="anomaly-insights-header">
        <div className="anomaly-insights-title-section">
          <h2 className="anomaly-insights-title">Anomaly Insights</h2>
          <div className="anomaly-insights-summary">
            <span className="summary-item resolving">
              <span className="summary-dot"></span>
              {resolvingCount} Resolving
            </span>
            <span className="summary-item resolved">
              <span className="summary-dot"></span>
              {resolvedCount} Resolved
            </span>
          </div>
        </div>
        
        {/* Hanya tampilkan navigation jika ada multiple pages */}
        {shouldShowNavigation && (
          <div className="anomaly-insights-navigation">
            <button 
              className="nav-arrow prev-arrow"
              onClick={prevCards}
              disabled={currentIndex === 0}
            >
              ‹
            </button>
            <button 
              className="nav-arrow next-arrow"
              onClick={nextCards}
              disabled={currentIndex + cardsPerView >= totalCards}
            >
              ›
            </button>
          </div>
        )}
      </div>
      
      <div className="anomaly-cards-container">
        {visibleCards.map((anomaly) => (
          <AnomalyCard key={anomaly.id} anomaly={anomaly} />
        ))}
      </div>
      
      <div className="anomaly-insights-footer">
        <span className="anomaly-count">
          {shouldShowNavigation 
            ? `Showing ${currentIndex + 1}-${Math.min(currentIndex + cardsPerView, totalCards)} of ${totalCards} anomalies`
            : `Showing all ${totalCards} anomalies`
          }
        </span>
        {shouldShowNavigation && (
          <span className="cards-per-view-info">
            • {cardsPerView} cards per page
          </span>
        )}
      </div>
    </div>
  );
};

export default AnomalyInsights; 