"use client"

import React, { useState, useEffect } from "react";
import "./hardening-server-application.css";
import { useHardeningServer } from "@/hooks/use-hardening-server";

export interface HardeningServer {
  id: string;
  serverName: string;
  application: string;
  status: "Comply" | "Not Comply" | "Not Applicable";
  lastScan: string;
  riskLevel: "Comply" | "Not Comply" | "Not Applicable";
  successRate: number;
  complianceScore: number;
  totalServer: number;
  description: string;
}

const HardeningServerCard: React.FC<{ server: HardeningServer }> = ({ server }) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Comply":
        return "✔";
      case "Not Comply":
        return "⚠";
      case "Not Applicable":
        return "✗";
      default:
        return "•";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Comply":
        return "#1ED760";
      case "Not Comply":
        return "#ff802d";
      case "Not Applicable":
        return "#4A90E2";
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
      case "Comply":
        return "rgba(30, 215, 96, 0.1)"; // Light green background
      case "Not Comply":
        return "rgba(255, 128, 45, 0.1)"; // Light orange background
      case "Not Applicable":
        return "rgba(74, 144, 226, 0.1)"; // Light blue background
      default:
        return "rgba(74, 144, 226, 0.1)"; // Light blue default
    }
  };

  // Get card border color based on status
  const getCardBorderColor = (status: string) => {
    switch (status) {
      case "Comply":
        return "rgba(30, 215, 96, 0.3)"; // Semi-transparent green border
      case "Not Comply":
        return "rgba(255, 128, 45, 0.3)"; // Semi-transparent orange border
      case "Not Applicable":
        return "rgba(74, 144, 226, 0.3)"; // Semi-transparent blue border
      default:
        return "rgba(74, 144, 226, 0.3)"; // Semi-transparent blue border
    }
  };

  const getRiskLevelColor = (riskLevel: string) => {
    switch (riskLevel) {
      case "Comply":
        return "#1ED760";
      case "Not Comply":
        return "#ff802d";
      case "Not Applicable":
        return "#7489d6";
      default:
        return "#7489d6";
    }
  };

  return (
    <div 
      className="hardening-server-card"
      data-status={server.status}
      style={{
        backgroundColor: getCardBackgroundColor(server.status),
        border: `1px solid ${getCardBorderColor(server.status)}`,
        borderLeft: `4px solid ${getStatusColor(server.status)}`
      }}
    >
      <div className="hardening-server-header">
        <div 
          className="hardening-server-status-indicator"
          style={{ backgroundColor: getStatusColor(server.status) }}
        >
          {getStatusIcon(server.status)}
        </div>
        <div className="hardening-server-status-text">Status: {server.status}</div>
        <div className="hardening-server-application-badge">
          <img src={getApplicationLogo(server.application)} alt={server.application} className="application-logo" />
        </div>
      </div>
      
      <div className="hardening-server-content">
        <h3 className="hardening-server-title">{server.serverName}</h3>
        <p className="hardening-server-description">{server.description}</p>
        
        <div className="hardening-server-metrics">
          <div className="metric-item">
            <span className="metric-label">Success Rate:</span>
            <span className="metric-value" style={{ color: getStatusColor(server.status) }}>
              {server.successRate.toFixed(1)}%
            </span>
          </div>
          <div className="metric-item">
            <span className="metric-label">Compliance Score:</span>
            <span className="metric-value" style={{ color: getStatusColor(server.status) }}>
              {server.complianceScore}
            </span>
          </div>
          <div className="metric-item">
            <span className="metric-label">Total Server:</span>
            <span className="metric-value" style={{ color: getStatusColor(server.status) }}>
              {server.totalServer}
            </span>
          </div>
        </div>
      </div>
      
      <div className="hardening-server-footer">
        <div className="hardening-server-meta">
          <span className="hardening-server-last-scan">Last scan: {server.lastScan}</span>
          <span className="hardening-server-risk-level" style={{ color: getStatusColor(server.status) }}>
            Status: {server.status}
          </span>
        </div>
        <div 
          className="hardening-server-status-badge"
          style={{ backgroundColor: getStatusColor(server.status) }}
        >
          {server.status.toUpperCase()}
        </div>
      </div>
    </div>
  );
};

const HardeningServerApplication: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const cardsPerView = 3;

  // Dummy data for demonstration
  const dummyHardeningData: HardeningServer[] = [
    {
      id: "1",
      serverName: "Audit Server in Application NDS",
      application: "NDS",
      status: "Comply",
      lastScan: "2 hours ago",
      riskLevel: "Comply",
      successRate: 95.8,
      complianceScore: 66.9,
      totalServer: 174,
      description: "Web server utama untuk aplikasi NDS dengan tingkat keamanan yang tinggi. Semua patch keamanan telah diterapkan dan tidak ada kerentanan kritis yang ditemukan."
    },
    {
      id: "2",
      serverName: "Audit Server in Application BRIMO",
      application: "BRIMO",
      status: "Not Comply",
      lastScan: "1 hour ago",
      riskLevel: "Not Comply",
      successRate: 78.3,
      complianceScore: 5,
      totalServer: 8,
      description: "Server database BRIMO dengan beberapa patch keamanan yang belum diterapkan. Ditemukan beberapa kerentanan dengan tingkat risiko sedang yang perlu segera ditangani."
    },
    {
      id: "3",
      serverName: "Audit Server in Application ESB",
      application: "ESB",
      status: "Comply",
      lastScan: "30 minutes ago",
      riskLevel: "Not Applicable",
      successRate: 45.2,
      complianceScore: 12,
      totalServer: 3,
      description: "Load balancer ESB dengan tingkat keamanan yang rendah. Banyak patch keamanan yang belum diterapkan dan ditemukan kerentanan kritis yang memerlukan tindakan segera."
    },
    {
      id: "4",
      serverName: "File Server BRISPOT-FS",
      application: "BRISPOT",
      status: "Comply",
      lastScan: "4 hours ago",
      riskLevel: "Not Applicable",
      successRate: 92.1,
      complianceScore: 1,
      totalServer: 22,
      description: "File server BRISPOT dengan konfigurasi keamanan yang sangat baik. Hampir semua patch keamanan telah diterapkan dan hanya ada satu kerentanan minor."
    },
    {
      id: "5",
      serverName: "Application Server NDS-APP",
      application: "NDS",
      status: "Comply",
      lastScan: "3 hours ago",
      riskLevel: "Not Comply",
      successRate: 82.7,
      complianceScore: 4,
      totalServer: 11,
      description: "Application server NDS dengan beberapa masalah keamanan yang perlu diperbaiki. Beberapa patch keamanan masih pending dan ada kerentanan yang perlu ditangani."
    },
    {
      id: "6",
      serverName: "Monitoring Server BRIMO-MON",
      application: "BRIMO",
      status: "Comply",
      lastScan: "5 hours ago",
      riskLevel: "Not Applicable",
      successRate: 88.9,
      complianceScore: 2,
      totalServer: 18,
      description: "Server monitoring BRIMO dengan sistem keamanan yang solid. Sebagian besar patch keamanan telah diterapkan dan hanya ada beberapa kerentanan minor."
    }
  ];

  // Use dummy data instead of API call for now
  const [hardeningData, setHardeningData] = useState<HardeningServer[]>(dummyHardeningData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const totalCards = hardeningData.length;

  // Comment out the API hook for now
  // const { data: hardeningData, loading, error, total: totalCards } = useHardeningServer({
  //   enabled: true,
  //   refetchInterval: 60000, // Refresh every minute
  // });

  // Calculate hardening server statistics
  const complyCount = hardeningData.filter(s => s.status === 'Comply').length;
  const notComplyCount = hardeningData.filter(s => s.status === 'Not Comply').length;
  const notApplicableCount = hardeningData.filter(s => s.status === 'Not Applicable').length;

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

  const visibleCards = hardeningData.slice(currentIndex, currentIndex + cardsPerView);

  // Jika semua data bisa ditampilkan dalam satu halaman, hide navigation
  const shouldShowNavigation = totalCards > cardsPerView;

  if (loading) {
    return (
      <div className="hardening-server-panel">
        <div className="hardening-server-header">
          <h2 className="hardening-server-title">Hardening Server Application</h2>
        </div>
        <div style={{ textAlign: 'center', padding: '40px', color: '#B0B8D1' }}>
          Loading hardening server data...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="hardening-server-panel">
        <div className="hardening-server-header">
          <h2 className="hardening-server-title">Hardening Server Application</h2>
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
    <div className="hardening-server-panel">
      <div className="hardening-server-header">
        <div className="hardening-server-title-section">
          <h2 className="hardening-server-title">Hardening Server Application</h2>
          <div className="hardening-server-summary">
            <span className="summary-item comply">
              <span className="summary-dot"></span>
              {complyCount} Comply
            </span>
            <span className="summary-item notComply">
              <span className="summary-dot"></span>
              {notComplyCount} Not Comply
            </span>
            <span className="summary-item notApplicable">
              <span className="summary-dot"></span>
              {notApplicableCount} Not Applicable
            </span>
          </div>
        </div>
        
        {/* Hanya tampilkan navigation jika ada multiple pages */}
        {shouldShowNavigation && (
          <div className="hardening-server-navigation">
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
      
      <div className="hardening-server-cards-container">
        {visibleCards.map((server) => (
          <HardeningServerCard key={server.id} server={server} />
        ))}
      </div>
      
      <div className="hardening-server-footer">
        <span className="hardening-server-count">
          {shouldShowNavigation 
            ? `Showing ${currentIndex + 1}-${Math.min(currentIndex + cardsPerView, totalCards)} of ${totalCards} servers`
            : `Showing all ${totalCards} servers`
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

export default HardeningServerApplication; 