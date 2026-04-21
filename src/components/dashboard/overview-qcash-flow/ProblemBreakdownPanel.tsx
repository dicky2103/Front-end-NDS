"use client"

import React from "react";
import { getLineColor } from "./utils";
import { convertSeverityToNumber } from "@/helper";

export interface ProblemItem {
  id: string;
  title: string;
  subtitle: string;
  ip: string;
  sev: number;
  desc?: string; // Optional description from API
  time?: string; // Optional time from API
}

// Interface for latest alert API response
export interface LatestAlertItem {
  severity: string;
  title: string;
  detail: string;
  desc: string;
  time: string;
}

interface Props {
  items: ProblemItem[] | LatestAlertItem[];
  useLatestAlerts?: boolean;
  loading?: boolean;
}

export default function ProblemBreakdownPanel({ items, useLatestAlerts = false, loading = false }: Props) {
  console.log('🔍 ProblemBreakdownPanel received:', { items, useLatestAlerts, itemsLength: items.length, loading });
  
  // Show loading state if requested and no items yet
  if (loading && (!items || items.length === 0)) {
    return (
      <aside className="qc-problem">
        <div className="qc-problem__header">
          <div className="qc-problem__title">Problem Breakdown</div>
        </div>
        <div className="qc-problem__sub">Loading latest alerts...</div>
      </aside>
    );
  }
  
  // Convert LatestAlertItem to ProblemItem if needed
  const convertedItems: ProblemItem[] = React.useMemo(() => {
    console.log('🔄 Converting items in ProblemBreakdownPanel:', { items, useLatestAlerts });
    
    if (useLatestAlerts && items.length > 0 && 'severity' in items[0]) {
      console.log('🔄 Converting LatestAlertItem to ProblemItem');
      return (items as LatestAlertItem[]).map((item, index) => {
        console.log(`🔄 Converting item ${index}:`, item);
        
        // Extract component type from detail if title is empty
        let title = item.title;
        if (!title || title.trim() === '') {
          // Keep empty title if backend sends empty
        }

        const convertedItem = {
          id: `alert-${index}`,
          title: title,
          subtitle: item.detail,
          ip: '', // Not available in latest alert response
          sev: convertSeverityToNumber(item.severity),
          desc: item.desc, // Store the description from API
          time: item.time // Store the time from API
        };
        
        console.log(`🔄 Converted item ${index}:`, convertedItem);
        return convertedItem;
      });
    }
    
    console.log('🔄 Using items as ProblemItem[] directly');
    return items as ProblemItem[];
  }, [items, useLatestAlerts]);
  
  console.log('✅ Final convertedItems:', convertedItems);

  const [expandedItems, setExpandedItems] = React.useState<Set<string>>(new Set());
  
  // Filter state
  const [selectedDetailFilter, setSelectedDetailFilter] = React.useState<string>('all');
  const [isFilterOpen, setIsFilterOpen] = React.useState<boolean>(false);
  const filterRef = React.useRef<HTMLDivElement>(null);
  const selectedFilterLabel = React.useMemo(() => (
    selectedDetailFilter === 'all' ? 'All Data Source' : selectedDetailFilter
  ), [selectedDetailFilter]);

  // Close dropdown on outside click
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  // Extract unique detail values for filter options
  const detailFilterOptions = React.useMemo(() => {
    const details = new Set<string>();
    convertedItems.forEach(item => {
      if (item.subtitle && item.subtitle.trim() !== '') {
        details.add(item.subtitle);
      }
    });
    return Array.from(details).sort();
  }, [convertedItems]);

  // Filter items based on selected detail filter
  const filteredItems = React.useMemo(() => {
    if (selectedDetailFilter === 'all') {
      return convertedItems;
    }
    return convertedItems.filter(item => item.subtitle === selectedDetailFilter);
  }, [convertedItems, selectedDetailFilter]);
  
  const compCount = React.useMemo(() => new Set(filteredItems.map(i => i.title)).size, [filteredItems]);
  
  // Count alerts by severity (based on filtered items)
  const alertCounts = React.useMemo(() => {
    const counts = {
      veryHigh: 0,
      high: 0,
      medium: 0,
      low: 0
    };
    
    filteredItems.forEach(item => {
      switch(item.sev) {
        case 3:
          counts.veryHigh++;
          break;
        case 2:
          counts.high++;
          break;
        case 1:
          counts.medium++;
          break;
        case 0:
          counts.low++;
          break;
        default:
          counts.low++;
      }
    });
    
    return counts;
  }, [filteredItems]);
  
  // Pagination state
  const [currentPage, setCurrentPage] = React.useState<number>(0);
  const itemsPerPage = 6;
  
  // Calculate pagination (based on filtered items)
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const startIndex = currentPage * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredItems.slice(startIndex, endIndex);
  
  // Debug logging
  React.useEffect(() => {
    console.log('Pagination debug:', {
      totalItems: filteredItems.length,
      currentPage: currentPage + 1,
      totalPages,
      itemsPerPage,
      currentItemsCount: currentItems.length
    });
  }, [filteredItems.length, currentPage, totalPages, currentItems.length]);
  
  // Reset to first page when items or filter change
  React.useEffect(() => {
    setCurrentPage(0);
  }, [filteredItems.length, selectedDetailFilter]);

  // Pagination navigation functions
  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(0, prev - 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(totalPages - 1, prev + 1));
  };

  const toggleExpanded = (itemId: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  return (
    <aside className="qc-problem">
      <div className="qc-problem__header">
        <div className="qc-problem__title" style={{ display: 'flex', alignItems: 'center', gap: '30px' }}>
          <span>Problem Breakdown</span>
          {/* Filter next to title */}
          <div ref={filterRef} style={{ position: 'relative' }}>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isFilterOpen}
              onClick={() => setIsFilterOpen((v) => !v)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: 'auto',
                minWidth: '140px',
                maxWidth: '140px',
                minHeight: '36px',
                padding: '6px 6px',
                borderRadius: '8px',
                background: '#2563eb',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
                cursor: 'pointer',
                outline: 'none',
                border: 'none',
                left: '14px',
                whiteSpace: 'nowrap',
                overflow: 'hidden'
              }}
            >
              <span style={{ 
                overflow: 'hidden', 
                textOverflow: 'ellipsis', 
                whiteSpace: 'nowrap',
                flex: 1,
                minWidth: 0
              }}>{selectedFilterLabel}</span>
              <span style={{ marginLeft: '8px', opacity: 0.95, flexShrink: 0 }}>▾</span>
            </button>
            {isFilterOpen && (
              <div
                role="listbox"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  left: 'auto',
                  background: '#ffffff',
                  color: '#111827',
                  borderRadius: '8px',
                  boxShadow: '0 10px 20px rgba(0,0,0,0.25)',
                  padding: '6px',
                  zIndex: 10,
                  minWidth: '220px'
                }}
              >
                <div
                  role="option"
                  aria-selected={selectedDetailFilter === 'all'}
                  onClick={() => {
                    setSelectedDetailFilter('all');
                    setIsFilterOpen(false);
                  }}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 500,
                    background: selectedDetailFilter === 'all' ? 'rgba(37,99,235,0.08)' : 'transparent'
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(17,24,39,0.06)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = selectedDetailFilter === 'all' ? 'rgba(37,99,235,0.08)' : 'transparent'; }}
                >
                  All Data Source
                </div>
                {detailFilterOptions.map((detail) => (
                  <div
                    key={detail}
                    role="option"
                    aria-selected={selectedDetailFilter === detail}
                    onClick={() => {
                      setSelectedDetailFilter(detail);
                      setIsFilterOpen(false);
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: 500,
                      background: selectedDetailFilter === detail ? 'rgba(37,99,235,0.08)' : 'transparent'
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(17,24,39,0.06)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = selectedDetailFilter === detail ? 'rgba(37,99,235,0.08)' : 'transparent'; }}
                  >
                    {detail}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* dropdown moved to header */}
      <div className="qc-problem__sub" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span>{filteredItems.length} going event in {compCount} component</span>
          <span style={{ marginLeft: '8px', fontSize: '0.9em', opacity: 0.7 }}>
            (Page {Math.min(currentPage + 1, Math.max(1, totalPages))} of {Math.max(1, totalPages)})
          </span>
        </div>
        {totalPages > 1 && (
          <div className="qc-problem__nav" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button 
              className="qc-problem__btn" 
              aria-label="Prev" 
              onClick={goToPreviousPage}
              disabled={currentPage === 0}
              style={{ 
                opacity: currentPage === 0 ? 0.5 : 1,
                cursor: currentPage === 0 ? 'not-allowed' : 'pointer'
              }}
            >
              ‹
            </button>
            <button 
              className="qc-problem__btn" 
              aria-label="Next" 
              onClick={goToNextPage}
              disabled={currentPage >= totalPages - 1}
              style={{ 
                opacity: currentPage >= totalPages - 1 ? 0.5 : 1,
                cursor: currentPage >= totalPages - 1 ? 'not-allowed' : 'pointer'
              }}
            >
              ›
            </button>
          </div>
        )}
      </div>
      {(alertCounts.veryHigh >= 0 || alertCounts.high >= 0 || alertCounts.medium >= 0 || alertCounts.low >= 0) && (
        <div className="qc-problem__sub" style={{ marginTop: '8px' }}>
          {/* Bar Chart */}
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '4px',
            marginBottom: '8px'
          }}>
            {alertCounts.veryHigh >= 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ 
                  display: 'inline-block', 
                  width: '8px', 
                  height: '8px', 
                  borderRadius: '50%', 
                  backgroundColor: '#ef4444'
                }}></span>
                <span style={{ fontSize: '0.8em', minWidth: '60px' }}>Very High</span>
                <div style={{ 
                  flex: 1, 
                  height: '12px', 
                  backgroundColor: '#374151', 
                  borderRadius: '6px',
                  overflow: 'hidden'
                }}>
                  <div style={{ 
                    height: '100%', 
                    width: `${Math.min(100, ((alertCounts.veryHigh / ((alertCounts.veryHigh + alertCounts.high) || 0 || 1)) * 100))}%`,
                    backgroundColor: alertCounts.veryHigh > 0 ? '#ef4444' : 'transparent',
                    borderRadius: '6px'
                  }}></div>
                </div>
                <span style={{ fontSize: '0.8em', minWidth: '20px', textAlign: 'right' }}>{alertCounts.veryHigh}</span>
              </div>
            )}
            {alertCounts.high >= 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ 
                  display: 'inline-block', 
                  width: '8px', 
                  height: '8px', 
                  borderRadius: '50%', 
                  backgroundColor: '#f59e0b'
                }}></span>
                <span style={{ fontSize: '0.8em', minWidth: '60px' }}>High</span>
                <div style={{ 
                  flex: 1, 
                  height: '12px', 
                  backgroundColor: '#374151', 
                  borderRadius: '6px',
                  overflow: 'hidden'
                }}>
                  <div style={{ 
                    height: '100%', 
                    width: `${Math.min(100, ((alertCounts.high / ((alertCounts.veryHigh + alertCounts.high) || 0 || 1)) * 100))}%`,
                    backgroundColor: alertCounts.high > 0 ? '#f59e0b' : 'transparent',
                    borderRadius: '6px'
                  }}></div>
                </div>
                <span style={{ fontSize: '0.8em', minWidth: '20px', textAlign: 'right' }}>{alertCounts.high}</span>
              </div>
            )}
          </div>
        </div>
      )}
      <div className="qc-problem__list">
        {currentItems.map((it) => {
          const isExpanded = expandedItems.has(it.id);
          const description = it.desc || 'No description available';
          return (
            <div key={it.id} className={`qc-problem__card qc-sev-${Math.min(3, Math.max(0, it.sev ?? 0))}`}>
              <div className="qc-problem__card-header">
                <div className={`qc-problem__dot qc-sev-${Math.min(3, Math.max(0, it.sev ?? 0))}`} />
                <div className="qc-problem__card-detail">{it.subtitle}</div>
              </div>
              <div className="qc-problem__card-title">Impacted Service : {it.title}</div>
              <div className="qc-problem__card-description">{description}</div>
              <div className="qc-problem__card-time">{it.time || 'Unknown time'}</div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

