'use client'

import * as React from 'react'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import DropdownTime from '../overview/button/dropdown-time'
import './main-page.css'
import { get } from '@/common/api'
import type { PaginatedResponse } from '@/common/api/type'

// Charts
const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

// Types
interface MonitoringCard {
  id: string
  name: string
  icon: string
  unitsMonitored: number
  unitAnomaly: number
  borderColor: string
  severity?: number
}

interface Unit {
  name: string
  cpuUsage: number
  memoryUsage: string
  memoryTotal: string
  diskLatency: string
  networkTraffic: string
  dataSource?: string
}

// Default time ranges for dropdown
const defaultTimeRanges: Record<string, number> = {
  'Last 1 minutes': 1,
  'Last 5 minutes': 5,
  'Last 15 minutes': 15,
  'Last 30 minutes': 30,
  'Last 1 hours': 60,
  'Last 3 hours': 180
}

// Auto refresh intervals
const refreshIntervals: Record<string, number> = {
  '30 seconds': 30000,
  '1 minute': 60000,
  '5 minutes': 300000,
  '10 minutes': 600000,
  '30 minutes': 1800000,
  '1 hour': 3600000,
}

export default function MainPageDetailComponent(): React.JSX.Element {
  const [selectedRange, setSelectedRange] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('detail-component-selected-range')
      return saved || 'Last 1 minutes'
    }
    return 'Last 1 minutes'
  })
  const [refreshInterval, setRefreshInterval] = useState<number | null>(30000)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [showAutoRefreshDropdown, setShowAutoRefreshDropdown] = useState<boolean>(false)
  const autoRefreshDropdownRef = useRef<HTMLDivElement>(null)
  const [dataSource, setDataSource] = useState('vm')
  const [sortColumn, setSortColumn] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState<number>(1)
  const [pageSize, setPageSize] = useState<number>(10)
  const [totalRows, setTotalRows] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(0)
  const [totalAnomaly, setTotalAnomaly] = useState<number>(0)
  const [pageInput, setPageInput] = useState<string>('1')
  const [identifierOptions, setIdentifierOptions] = useState<Record<string, string[]>>({})
  const [selectedIdentifierField, setSelectedIdentifierField] = useState<string>('')
  const [selectedIdentifierValue, setSelectedIdentifierValue] = useState<string>('')
  const [metricsOptions, setMetricsOptions] = useState<string[]>([])
  const [backendSeverityOptions, setBackendSeverityOptions] = useState<string[]>([])
  const [showFilterModal, setShowFilterModal] = useState<boolean>(false)
  const [selectedAnomalies, setSelectedAnomalies] = useState<string[]>([])
  const [selectedSeverities, setSelectedSeverities] = useState<string[]>([])
  const [selectedServiceNames, setSelectedServiceNames] = useState<string[]>([])
  const [selectedSites, setSelectedSites] = useState<string[]>([])
  const [selectedIdentifiers, setSelectedIdentifiers] = useState<Record<string, string[]>>({})
  const [identifierSearch, setIdentifierSearch] = useState<Record<string, string>>({})
  const [serviceSearch, setServiceSearch] = useState<string>('')
  const [expandedRow, setExpandedRow] = useState<any | null>(null)
  const [expandedLoading, setExpandedLoading] = useState<boolean>(false)
  const [expandedError, setExpandedError] = useState<string | null>(null)
  const [expandedData, setExpandedData] = useState<any[] | null>(null)
  const [expandedLine, setExpandedLine] = useState<Array<{
    title: string;
    categories: string[];
    values: number[];
    points: { x: number; y: number }[];
    anomaliesPoints?: { x: number; y: number }[];
  }>>([])
  const [selectedChartTitles, setSelectedChartTitles] = useState<string[]>([])
  const [showMetricPicker, setShowMetricPicker] = useState<boolean>(false)
  const metricDropdownRef = useRef<HTMLDivElement>(null)
  const [expandedTimeRange, setExpandedTimeRange] = useState<string>('Last 1 minutes')
  const [expandedIdentifierOptions, setExpandedIdentifierOptions] = useState<Record<string, string[]>>({})
  const [expandedSelectedIdentifiers, setExpandedSelectedIdentifiers] = useState<Record<string, string>>({})
  const [expandedIdentifierSearch, setExpandedIdentifierSearch] = useState<Record<string, string>>({})
  const [showExpandedIdentifierPicker, setShowExpandedIdentifierPicker] = useState<boolean>(false)
  const expandedIdentifierDropdownRef = useRef<HTMLDivElement>(null)
  // Track previous expandedSelectedIdentifiers to detect actual changes (not from fetchExpandedIdentifierOptions)
  const prevExpandedSelectedIdentifiersRef = useRef<Record<string, string>>({})
  const isInitialLoadRef = useRef<boolean>(false)
  const expandedRowIdRef = useRef<any>(null)
  const prevExpandedTimeRangeRef = useRef<string>('')
  const lastFetchedStatRowRef = useRef<any>(null)
  const lastFetchedStatParamsRef = useRef<string>('')
  const lastFetchedLineRowRef = useRef<any>(null)
  const lastFetchedLineParamsRef = useRef<string>('')
  const prevDataSourceRef = useRef<string>('')
  const expandedIdentifierOptionsReadyRef = useRef<boolean>(false)
  // Shared zoom state for synchronized zooming across all charts
  const [sharedZoomRange, setSharedZoomRange] = useState<{ min: number | null; max: number | null }>({ min: null, max: null })
  const chartRefs = useRef<Record<string, any>>({})
  // State for expanded charts (full-width mode) - can have multiple expanded charts
  const [expandedChartIndices, setExpandedChartIndices] = useState<Set<number>>(new Set())

  // Constants / state for backend path params
  const APPLICATION = 'qcash'
  const [componentName, setComponentName] = useState<string>('')

  // Monitoring cards data (dynamic)
  const [monitoringCards, setMonitoringCards] = useState<MonitoringCard[]>([])
  const [cardsLoading, setCardsLoading] = useState<boolean>(false)
  const cardIconMap: Record<string, string> = {
    dynatrace: '/assets/dashboard/overview-qcash/dyna.png',
    VM: '/assets/dashboard/overview/node-icon-vm.svg',
    Datastore: '/assets/dashboard/overview/node-icon-storage.svg',
    Host: '/assets/dashboard/overview/node-icon-host.svg',
  }

  // Raw rows from API for dynamic table
  const [rawRows, setRawRows] = useState<any[]>([])

  // Format WIB (UTC+7) to 'YYYY-MM-DD HH:mm:ss' (robust, avoids locale artifacts)
  const formatToWib = (date: Date): string => {
    const utc = date.getTime() + date.getTimezoneOffset() * 60000 
    const wib = new Date(utc + 7 * 60 * 60 * 1000)
    const pad = (n: number) => `${n}`.padStart(2, '0')
    return `${wib.getUTCFullYear()}-${pad(wib.getUTCMonth() + 1)}-${pad(wib.getUTCDate())} ${pad(wib.getUTCHours())}:${pad(wib.getUTCMinutes())}:${pad(wib.getUTCSeconds())}`
  }

  // Resolve start and end time based on selectedRange
  const resolveTimeRange = (): { start: string; end: string; isCustom: boolean } => {
    // Custom range pattern: "YYYY-MM-DD HH:mm:ss - YYYY-MM-DD HH:mm:ss"
    if (selectedRange && selectedRange.includes(' - ')) {
      const [startStr, endStr] = selectedRange.split(' - ')
      // Basic validation
      if (startStr && endStr && !Number.isNaN(new Date(startStr).getTime()) && !Number.isNaN(new Date(endStr).getTime())) {
        return { start: startStr, end: endStr, isCustom: true }
      }
    }
    // Fallback to predefined relative minutes
    const minutes = defaultTimeRanges[selectedRange] ?? 1
    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - minutes * 60 * 1000)
    // Add +7 hours for non-custom ranges (server expects UTC-like time)
    const plus7 = 7 * 60 * 60 * 1000
    const startAdj = new Date(startDate.getTime() + plus7)
    const endAdj = new Date(endDate.getTime() + plus7)
    return { start: formatToWib(startAdj), end: formatToWib(endAdj), isCustom: false }
  }

  // Resolve start and end time for expanded panel based on expandedTimeRange
  const resolveExpandedTimeRange = (): { start: string; end: string; isCustom: boolean } => {
    // Custom range pattern: "YYYY-MM-DD HH:mm:ss - YYYY-MM-DD HH:mm:ss"
    if (expandedTimeRange && expandedTimeRange.includes(' - ')) {
      const [startStr, endStr] = expandedTimeRange.split(' - ')
      // Basic validation
      if (startStr && endStr && !Number.isNaN(new Date(startStr).getTime()) && !Number.isNaN(new Date(endStr).getTime())) {
        return { start: startStr, end: endStr, isCustom: true }
      }
    }
    // Fallback to predefined relative minutes
    const minutes = defaultTimeRanges[expandedTimeRange] ?? 1
    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - minutes * 60 * 1000)
    // Add +7 hours for non-custom ranges (server expects UTC-like time)
    const plus7 = 7 * 60 * 60 * 1000
    const startAdj = new Date(startDate.getTime() + plus7)
    const endAdj = new Date(endDate.getTime() + plus7)
    return { start: formatToWib(startAdj), end: formatToWib(endAdj), isCustom: false }
  }

  // Read query params on mount to accept deep link from Overview Flow
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const qpComponent = params.get('component_name')
    const qpStart = params.get('start_time')
    const qpEnd = params.get('end_time')
    if (qpComponent) {
      setComponentName(qpComponent)
    }
    if (qpStart && qpEnd) {
      const rangeStr = `${qpStart} - ${qpEnd}`
      setSelectedRange(rangeStr)
      localStorage.setItem('detail-component-selected-range', rangeStr)
    }
  }, [])

  // Fetch monitoring cards dynamically
  const fetchMonitoringCards = async () => {
    try {
      setCardsLoading(true)
      
      // Don't fetch if componentName is empty
      if (!componentName) {
        setMonitoringCards([])
        setCardsLoading(false)
        return
      }
      
      const { start, end, isCustom } = resolveTimeRange()
      const endpoint = `overview/detail-component-card/${encodeURIComponent(APPLICATION)}/${encodeURIComponent(componentName)}`
      const queries: Record<string, any> = {
        start_time: encodeURIComponent(start),
        end_time: encodeURIComponent(end),
      }
      const res = await get<Record<string, { path?: string; unit_monitored: any; unit_anomaly: any; severity?: any }>>(endpoint, {
        queries,
        withAuth: true,
      })
      const payload = (res.data ?? {}) as Record<string, any>
      const items: MonitoringCard[] = Object.keys(payload).map((key) => {
        const val = payload[key] ?? {}
        const unitMon = Number(parseFloat(String(val.unit_monitored ?? 0)) || 0)
        const unitAn = Number(parseFloat(String(val.unit_anomaly ?? 0)) || 0)
        const sev = Number.parseInt(String(val.severity ?? 0), 10)
        const name = key
        const icon = (val.path && val.path.trim()) ? val.path : (cardIconMap[name] ?? '/assets/dashboard/overview/node-icon-apm.svg')
        // Severity-based color: 0 #57F000, 1 #FBE83A, 2 #FFB302, 3 #FE3839
        const borderColor = sev === 3 ? '#FE3839' : sev === 2 ? '#FFB302' : sev === 1 ? '#FBE83A' : '#57F000'
        return {
          id: key.toLowerCase().replace(/\s+/g, '-'),
          name,
          icon,
          unitsMonitored: unitMon,
          unitAnomaly: unitAn,
          borderColor,
          severity: sev,
        }
      })
      setMonitoringCards(items)
      if (items.length > 0 && !items.some(c => c.name === dataSource)) {
        setDataSource(items[0].name)
      }
    } catch {
      setMonitoringCards([])
    } finally {
      setCardsLoading(false)
    }
  }

  // Map a generic row from backend into Unit
  const mapRowToUnit = (row: any): Unit => {
    const value = row?.value ?? row
    const idf = row?.identifier ?? {}

    const nameKeyCandidates = [
      'name', 'vm_name', 'host_name', 'datastore_name', 'node_name', 'instance', 'device', 'server_name', 'caption'
    ]
    const foundNameKey = nameKeyCandidates.find(k => value?.[k] !== undefined || idf?.[k] !== undefined)
    const name = (value?.[foundNameKey as string] ?? idf?.[foundNameKey as string] ?? 'Unknown') as string

    const pickNumber = (...keys: string[]): number | null => {
      for (const k of keys) {
        const v = value?.[k]
        if (v === 0 || v) return typeof v === 'number' ? v : parseFloat(String(v))
      }
      return null
    }

    const cpu = pickNumber('cpu_usage', 'cpu_load', 'cpu', 'cpu_request_perc') ?? 0
    const mem = pickNumber('memory_usage', 'percent_memory_usage', 'memory_used', 'used_ram_memory')
    const disk = pickNumber('disk_latency', 'total_latency', 'disk_latency_read')
    const netIn = pickNumber('traffic', 'in_mbps', 'percent_in_bps')
    const netOut = pickNumber('out_mbps', 'percent_out_bps')

    const memoryUsageStr = mem != null ? `${mem.toFixed(2)}%` : '-'
    const memoryTotalStr = value?.memory_total ? String(value.memory_total) : ''

    let network = '-'
    if (netIn != null && netOut != null) network = `${(netIn + netOut).toFixed(2)} Mbit/s`
    else if (netIn != null) network = `${netIn.toFixed(2)} Mbit/s`

    return {
      name,
      cpuUsage: Number.isFinite(cpu) ? Number(cpu.toFixed(2)) : 0,
      memoryUsage: memoryUsageStr,
      memoryTotal: memoryTotalStr,
      diskLatency: disk != null ? `${disk.toFixed(0)} ms` : '-',
      networkTraffic: network,
      dataSource,
    }
  }

  const fetchUnits = async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Don't fetch if componentName is empty
      if (!componentName) {
        setRawRows([])
        setTotalRows(0)
        setTotalPages(0)
        setTotalAnomaly(0)
        setIsLoading(false)
        return
      }

      const { start, end, isCustom } = resolveTimeRange()

      const endpoint = `overview/detail-component-table/${encodeURIComponent(APPLICATION)}/${encodeURIComponent(componentName)}/${encodeURIComponent(dataSource)}`
      const queries: Record<string, any> = {
        start_time: encodeURIComponent(start),
        end_time: encodeURIComponent(end),
        page: page,
        limit: pageSize,
          // dynamic identifier single-select (legacy)
          ...(selectedIdentifierField && selectedIdentifierValue ? { [selectedIdentifierField]: encodeURIComponent(selectedIdentifierValue) } : {}),
          // multi filters
          ...(selectedAnomalies.length > 0 ? { anomaly: selectedAnomalies } : {}),
          ...(selectedSeverities.length > 0 ? { severity: selectedSeverities } : {}),
          ...(selectedSites.length > 0 ? { site: selectedSites } : {}),
          // all identifier filters (including source, vm_name, etc.)
          ...Object.entries(selectedIdentifiers).reduce((acc, [field, values]) => {
            if (values.length > 0) {
              acc[field] = values
            }
            return acc
          }, {} as Record<string, any>),
          // server-side global sorting across all pages
          ...(sortColumn
            ? sortDirection === 'asc'
              ? { orderByAsc: (sortColumn === 'time' ? 'timestamp' : sortColumn) }
              : { orderByDesc: (sortColumn === 'time' ? 'timestamp' : sortColumn) }
            : {}),
      }
      const res = await get<PaginatedResponse>(endpoint, {
        queries,
        withAuth: true,
      })

      const rows = (res.data?.rows as any[]) ?? []
      setRawRows(rows)
      setTotalRows(res.data?.total_rows ?? 0)
      setTotalPages(res.data?.total_pages ?? 0)
      setTotalAnomaly((res.data as any)?.total_anomaly ?? 0)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load data')
      setRawRows([])
      setTotalRows(0)
      setTotalPages(0)
      setTotalAnomaly(0)
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch identifier filter options for current dataSource
  const fetchIdentifierOptions = async () => {
    try {
      // Don't fetch if componentName is empty
      if (!componentName) {
        setIdentifierOptions({})
        setMetricsOptions([])
        setBackendSeverityOptions([])
        return
      }
      
      const { start, end, isCustom } = resolveTimeRange()
      const endpoint = `overview/detail-component-table/${encodeURIComponent(APPLICATION)}/${encodeURIComponent(componentName)}/${encodeURIComponent(dataSource)}/filter-options`
      const queries: Record<string, any> = {
        start_time: encodeURIComponent(start),
        end_time: encodeURIComponent(end),
      }
      const res = await get<Record<string, any>>(endpoint, {
        queries,
        withAuth: true,
      })
      const identifiers = (res.data as any)?.identifiers ?? {}
      const metrics = (res.data as any)?.metrics ?? []
      const sev = (res.data as any)?.severity ?? []
      setIdentifierOptions(identifiers)
      setMetricsOptions(metrics)
      setBackendSeverityOptions(sev)
      // Remove selected identifiers if field not in new identifiers
      const filteredSelectedIdentifiers = Object.keys(selectedIdentifiers).reduce((acc, key) => {
        if (identifiers[key]) {
          acc[key] = selectedIdentifiers[key]
        }
        return acc
      }, {} as Record<string, string[]>)
      if (Object.keys(filteredSelectedIdentifiers).length !== Object.keys(selectedIdentifiers).length) {
        setSelectedIdentifiers(filteredSelectedIdentifiers)
      }
      // Reset selected values if current field not in new identifiers
      if (!identifiers[selectedIdentifierField]) {
        setSelectedIdentifierField('')
        setSelectedIdentifierValue('')
      }
    } catch {
      setIdentifierOptions({})
      setSelectedIdentifierField('')
      setSelectedIdentifierValue('')
      setMetricsOptions([])
      setBackendSeverityOptions([])
    }
  }

  // Handle sort
  const handleSort = (column: string) => {
    if (sortColumn === column) {
      // Toggle direction if same column
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      // Set new column and default to ascending
      setSortColumn(column)
      setSortDirection('asc')
    }
    setPage(1)
  }

  // Dynamic columns from response
  // Preserve identifier key order as provided by backend (first-seen order across rows)
  const identifierKeys = React.useMemo(() => {
    const ordered: string[] = []
    const seen = new Set<string>()
    for (const r of rawRows) {
      const idObj = r?.identifier ?? {}
      for (const k of Object.keys(idObj)) {
        if (!seen.has(k)) {
          seen.add(k)
          ordered.push(k)
        }
      }
    }
    return ordered
  }, [rawRows])

  const metricKeys = React.useMemo(() => {
    const set = new Set<string>()
    rawRows.forEach(r => Object.keys(r?.value ?? {}).forEach(k => set.add(k)))
    return Array.from(set)
  }, [rawRows])

  // Helper function to get first identifier key, skipping "site" if it's the first one
  // But if "site" is the only field, use it
  const getFirstIdentifierKey = (keys: string[]): string | null => {
    if (keys.length === 0) return null
    // If first key is "site" and there are other fields, skip "site" and return second key
    if (keys[0] === 'site' && keys.length > 1) {
      return keys[1]
    }
    // Otherwise, return first key (including "site" if it's the only field)
    return keys[0]
  }

  // Humanize keys/titles (handles snake_case and kebab-case)
  const humanize = (key: string) => key.replace(/[_-]+/g, ' ').replace(/\b\w/g, s => s.toUpperCase())

  // Format component name: if 3 chars or less, uppercase all; otherwise first word uppercase, rest title case
  const formatComponentName = (componentName: string): string => {
    const cleaned = componentName.trim()
    // If 3 characters or less, return uppercase
    if (cleaned.length <= 3) {
      return cleaned.toUpperCase()
    }
    // Split by underscore or hyphen
    const parts = cleaned.split(/[_-]+/).filter(p => p.length > 0)
    if (parts.length === 0) return cleaned
    // First part uppercase, rest title case
    const formatted = parts.map((part, index) => {
      if (index === 0) {
        return part.toUpperCase()
      }
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
    })
    return formatted.join(' ')
  }

  const dynamicSortedRows = React.useMemo(() => {
    // Rows are already sorted by the server (global sort across pages)
    // Filter to show only rows with anomaly (is_anomaly > 0 or severity > 0)
    return rawRows.filter((row) => {
      const severity = row?.severity ?? {}
      const isAnomaly = row?.is_anomaly ?? {}
      const value = row?.value ?? {}
      
      // Get all metric keys from value, severity, or is_anomaly
      const allMetricKeys = new Set([
        ...Object.keys(value),
        ...Object.keys(severity),
        ...Object.keys(isAnomaly)
      ])
      
      // If no metric keys exist, hide the row
      if (allMetricKeys.size === 0) {
        return false
      }
      
      // Check if there's at least one metric with severity > 0 or is_anomaly > 0
      const hasSeverityOrAnomaly = Array.from(allMetricKeys).some((key) => {
        const sev = typeof severity[key] === 'number' ? severity[key] : parseInt(String(severity[key] ?? 0), 10)
        const anom = typeof isAnomaly[key] === 'number' ? isAnomaly[key] : parseInt(String(isAnomaly[key] ?? 0), 10)
        return sev > 0 || anom > 0
      })
      
      return hasSeverityOrAnomaly
    })
  }, [rawRows])

  // Fetch when controls change
  useEffect(() => {
    fetchUnits()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    selectedRange,
    dataSource,
    componentName,
    page,
    pageSize,
    selectedIdentifierField,
    selectedIdentifierValue,
    selectedAnomalies,
    selectedSeverities,
    selectedSites,
    selectedIdentifiers,
    sortColumn,
    sortDirection,
  ])

  // Fetch cards when time range changes, componentName changes, or on mount
  useEffect(() => {
    fetchMonitoringCards()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRange, componentName])

  // Fetch identifier options when dataSource, time range, or componentName changes
  useEffect(() => {
    if (!dataSource) return
    fetchIdentifierOptions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSource, selectedRange, componentName])

  // Helpers for filter modal
  const serviceField = React.useMemo(() => {
    const keys = Object.keys(identifierOptions || {})
    const candidates = ['service', 'service_name', 'workload', 'workload_metric', 'identifier_name', 'pod', 'hostname', 'host_name', 'device']
    for (const c of candidates) {
      if (keys.includes(c)) return c
    }
    // fallback to first key
    return keys[0] || ''
  }, [identifierOptions])

  const serviceOptions = React.useMemo(() => {
    const list = identifierOptions[serviceField] ?? []
    if (!serviceSearch) return list
    const q = serviceSearch.toLowerCase()
    return list.filter((v) => String(v).toLowerCase().includes(q))
  }, [identifierOptions, serviceField, serviceSearch])

  const siteOptions = React.useMemo(() => identifierOptions['site'] ?? [], [identifierOptions])

  // Get all identifier fields except site (site is displayed separately)
  const otherIdentifierFields = React.useMemo(() => {
    const allKeys = Object.keys(identifierOptions || {})
    return allKeys.filter(key => key && key !== 'site')
  }, [identifierOptions])

  // Helper to get filtered options for an identifier field
  const getFilteredIdentifierOptions = (field: string) => {
    const list = identifierOptions[field] ?? []
    const search = identifierSearch[field] || ''
    let filtered = !search ? list : list.filter((v) => String(v).toLowerCase().includes(search.toLowerCase()))
    
    // Sort: selected values first, then others
    const selectedValues = selectedIdentifiers[field] || []
    if (selectedValues.length > 0) {
      filtered = [
        ...filtered.filter(v => selectedValues.includes(v)),
        ...filtered.filter(v => !selectedValues.includes(v))
      ]
    }
    
    return filtered
  }

  const severityMap: Record<string, string> = {
    '3': 'Very High',
    '2': 'High',
    '1': 'Medium',
  }

  const toggleArrayValue = (arr: string[], v: string): string[] => {
    return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]
  }

  // Handle card click to filter data source
  const handleCardClick = (cardName: string) => {
    setDataSource(cardName)
    setSelectedIdentifierField('')
    setSelectedIdentifierValue('')
    setPage(1)
  }

  // Handle data source dropdown change
  const handleDataSourceChange = (value: string) => {
    setDataSource(value)
    setSelectedIdentifierField('')
    setSelectedIdentifierValue('')
    setPage(1)
  }

  // Get sort icon for column
  const getSortIcon = (column: string) => {
    if (sortColumn !== column) {
      return (
        <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" className="detail-component-sort-icon">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
        </svg>
      )
    }
    if (sortDirection === 'asc') {
      return (
        <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" className="detail-component-sort-icon detail-component-sort-icon-active">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
        </svg>
      )
    } else {
      return (
        <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" className="detail-component-sort-icon detail-component-sort-icon-active">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      )
    }
  }

  // Handle time range change
  const handleChangeTimeRange = (rangeKey: string) => {
    setSelectedRange(rangeKey)
    if (typeof window !== 'undefined') {
      localStorage.setItem('detail-component-selected-range', rangeKey)
    }
  }

  // Handle refresh now
  const handleRefreshNow = () => {
    fetchUnits()
    fetchMonitoringCards()
  }

  // Handle auto refresh toggle
  const handleToggleAutoRefresh = () => {
    setAutoRefresh(!autoRefresh)
  }

  // Handle refresh interval change
  const handleRefreshIntervalChange = (interval: string) => {
    setRefreshInterval(refreshIntervals[interval])
    setShowAutoRefreshDropdown(false)
  }

  // Auto refresh functionality
  useEffect(() => {
    if (!autoRefresh || !refreshInterval) return

    const interval = setInterval(() => {
      fetchUnits()
      fetchMonitoringCards()
    }, refreshInterval)

    return () => clearInterval(interval)
  }, [autoRefresh, refreshInterval, selectedRange, dataSource])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (autoRefreshDropdownRef.current && !autoRefreshDropdownRef.current.contains(event.target as Node)) {
        setShowAutoRefreshDropdown(false)
      }
    }

    if (showAutoRefreshDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showAutoRefreshDropdown])

  const totalUnits = totalAnomaly
  const colCount = 1 + identifierKeys.length + metricKeys.length
  
  // Use total_anomaly from backend for pagination calculation
  // Note: Backend returns all rows (including non-anomaly), we filter in client
  // So pagination is based on total_anomaly, but actual displayed rows are filtered
  const filteredTotalRows = totalAnomaly
  const filteredTotalPages = Math.max(Math.ceil(totalAnomaly / pageSize), 1)
  
  // Calculate range based on filtered rows for current page
  const currentPageFilteredRows = dynamicSortedRows.length
  const rangeStart = currentPageFilteredRows === 0 ? 0 : (page - 1) * pageSize + 1
  const rangeEnd = Math.min((page - 1) * pageSize + currentPageFilteredRows, totalAnomaly)
  
  // Backend already handles pagination, so use filtered rows directly for current page
  // We don't do additional client-side pagination since backend already paginated
  const paginatedRows = dynamicSortedRows

  const handleChangePageSize = (value: number) => {
    setPageSize(value)
    setPage(1)
  }

  const handleNextPage = () => {
    if (page < filteredTotalPages) setPage(page + 1)
  }

  const handlePrevPage = () => {
    if (page > 1) setPage(page - 1)
  }

  // Keep page input in sync with current page
  useEffect(() => {
    setPageInput(String(page))
  }, [page])

  // Reset page if it exceeds filtered total pages
  useEffect(() => {
    if (page > filteredTotalPages && filteredTotalPages > 0) {
      setPage(1)
    }
  }, [filteredTotalPages, page])

  const handlePageInputChange = (value: string) => {
    // allow only digits
    const digitsOnly = value.replace(/[^0-9]/g, '')
    setPageInput(digitsOnly)
  }

  const commitPageInput = () => {
    const parsed = parseInt(pageInput, 10)
    if (Number.isNaN(parsed)) {
      setPageInput(String(page))
      return
    }
    const maxPage = Math.max(filteredTotalPages || 1, 1)
    const next = Math.min(Math.max(parsed, 1), maxPage)
    setPage(next)
  }

  const closeExpanded = () => {
    setExpandedRow(null)
    setExpandedChartIndices(new Set())
  }

  // Initialize expanded time range when a row is expanded
  useEffect(() => {
    if (expandedRow) {
      const rowChanged = expandedRowIdRef.current !== expandedRow
      if (rowChanged) {
        isInitialLoadRef.current = true
        expandedRowIdRef.current = expandedRow
        // Don't set prevExpandedTimeRangeRef here - will be set after expandedTimeRange is set
        prevExpandedSelectedIdentifiersRef.current = {}
        lastFetchedStatRowRef.current = null
        lastFetchedStatParamsRef.current = ''
        lastFetchedLineRowRef.current = null
        lastFetchedLineParamsRef.current = ''
        // Reset dataSource tracking when row changes to ensure fresh fetch
        prevDataSourceRef.current = ''
        // Clear old data immediately when row changes to prevent showing stale data
        setExpandedData(null)
        setExpandedLine([])
        // Clear identifier options to force fresh fetch
        setExpandedIdentifierOptions({})
        // Don't set expandedSelectedIdentifiers here - let fetchExpandedIdentifierOptions set it
        // This prevents double fetch with different identifiers
        setExpandedSelectedIdentifiers({})
        // Mark that identifier options are not ready yet
        expandedIdentifierOptionsReadyRef.current = false
        // Reset zoom when row changes
        setSharedZoomRange({ min: null, max: null })
        // Reset expanded charts when row changes
        setExpandedChartIndices(new Set())
      }
      
      setExpandedTimeRange(selectedRange)
      // Reset prevExpandedTimeRangeRef when row changes so useEffect can set it properly
      if (rowChanged) {
        prevExpandedTimeRangeRef.current = ''
      }
      setExpandedIdentifierSearch({})
    } else {
      expandedRowIdRef.current = null
      isInitialLoadRef.current = false
      lastFetchedStatRowRef.current = null
      lastFetchedStatParamsRef.current = ''
      lastFetchedLineRowRef.current = null
      lastFetchedLineParamsRef.current = ''
      // Clear data when panel is closed
      setExpandedData(null)
      setExpandedLine([])
      expandedIdentifierOptionsReadyRef.current = false
      // Reset zoom when panel is closed
      setSharedZoomRange({ min: null, max: null })
      // Reset expanded charts when panel is closed
      setExpandedChartIndices(new Set())
      // Cleanup chart event listeners
      Object.values(chartRefs.current).forEach((chart: any) => {
        if (chart && chart._preventWheelZoom) {
          chart._preventWheelZoom()
        }
      })
      chartRefs.current = {}
    }
  }, [expandedRow, selectedRange])

  // Clear data when identifiers change (user manually changed identifier selection)
  // This prevents showing stale data from previous identifier selection
  useEffect(() => {
    if (!expandedRow) return
    
    // Skip clearing on initial load (when panel first opens)
    // isInitialLoadRef will be set to false after first fetch completes
    if (isInitialLoadRef.current) {
      // Update ref for initial load, but don't clear data (it's already cleared in row change handler)
      prevExpandedSelectedIdentifiersRef.current = expandedSelectedIdentifiers
      return
    }
    
    // Check if identifiers actually changed (not just initial set)
    const currentIdentifiers = expandedSelectedIdentifiers
    const prevIdentifiers = prevExpandedSelectedIdentifiersRef.current
    
    // Only clear if identifiers changed (user manually changed selection)
    const identifiersChanged = JSON.stringify(currentIdentifiers) !== JSON.stringify(prevIdentifiers)
    if (identifiersChanged) {
      // Clear old data immediately when identifier changes to prevent showing stale data
      setExpandedData(null)
      setExpandedLine([])
      // Reset fetch tracking to force new fetch
      lastFetchedStatRowRef.current = null
      lastFetchedStatParamsRef.current = ''
      lastFetchedLineRowRef.current = null
      lastFetchedLineParamsRef.current = ''
      // Update ref after clearing to track the change
      prevExpandedSelectedIdentifiersRef.current = currentIdentifiers
    }
  }, [expandedSelectedIdentifiers, expandedRow])

  // Note: expandedSelectedIdentifiers is also updated in fetchExpandedIdentifierOptions
  // when dataSource changes, but that's handled separately

  // Fetch identifier options for expanded panel
  const fetchExpandedIdentifierOptions = async () => {
    if (!expandedRow) return
    // Only reset identifier options if dataSource changed
    // This prevents blinking when opening panel for the same dataSource
    const dataSourceChanged = prevDataSourceRef.current !== dataSource
    if (dataSourceChanged) {
      // Reset identifier options when dataSource changes
      // This ensures fetchExpandedStat and fetchLine will wait for new options
      setExpandedIdentifierOptions({})
    }
    // Update dataSource tracking
    prevDataSourceRef.current = dataSource
    // NOTE: Don't reset expandedSelectedIdentifiers here to avoid blinking
    // It's already set correctly in useEffect when panel opens
    try {
      const { start, end } = resolveExpandedTimeRange()
      const endpoint = `overview/detail-component-table/${encodeURIComponent(APPLICATION)}/${encodeURIComponent(componentName)}/${encodeURIComponent(dataSource)}/filter-options`
      const queries: Record<string, any> = {
        start_time: encodeURIComponent(start),
        end_time: encodeURIComponent(end),
      }
      const res = await get<Record<string, any>>(endpoint, {
        queries,
        withAuth: true,
      })
      const identifiers = (res.data as any)?.identifiers ?? {}
      setExpandedIdentifierOptions(identifiers)
      
      // When dataSource changes, reset expandedSelectedIdentifiers to use identifiers from expandedRow
      // that are valid for the current dataSource
      // CRITICAL: Only use identifiers that exist in the fetched identifiers (valid for current dataSource)
      // This prevents using identifiers from previous dataSource (e.g., vm_name for host dataSource)
      const rowIdentifier = expandedRow?.identifier || {}
      const validIdentifiers: Record<string, string> = {}
      
      // Only use identifiers that exist in the fetched identifiers (valid for current dataSource)
      for (const key of Object.keys(identifiers)) {
        if (key === 'site') continue // Skip site identifier
        const value = rowIdentifier[key]
        if (value !== undefined && value !== null && value !== '' && value !== '-') {
          validIdentifiers[key] = value
        }
      }
      
      // Always set identifiers from row when they're available
      // This ensures we use the correct identifiers for the current dataSource
      // Check if the new identifiers are actually different from previous
      const prevIdentifiers = prevExpandedSelectedIdentifiersRef.current
      const isDifferent = JSON.stringify(prevIdentifiers) !== JSON.stringify(validIdentifiers)
      
      if (isDifferent) {
        prevExpandedSelectedIdentifiersRef.current = validIdentifiers
        setExpandedSelectedIdentifiers(validIdentifiers)
      }
      
      // Mark that identifier options are now ready
      expandedIdentifierOptionsReadyRef.current = true
    } catch {
      setExpandedIdentifierOptions({})
      setExpandedSelectedIdentifiers({})
      expandedIdentifierOptionsReadyRef.current = false
    }
  }

  // Set prevExpandedTimeRangeRef after initial load completes to track initial time range
  // Don't set it immediately when expandedTimeRange changes, wait for initial fetch to complete
  // This ensures createTimeRangeFromExpandedTimeRange can detect initial load correctly
  useEffect(() => {
    if (expandedRow && expandedRowIdRef.current === expandedRow && expandedTimeRange) {
      // Only set if initial load is complete (isInitialLoadRef is false)
      // This ensures we set it AFTER the first fetch, not before
      if (!isInitialLoadRef.current && prevExpandedTimeRangeRef.current === '') {
        prevExpandedTimeRangeRef.current = expandedTimeRange
      }
    }
  }, [expandedRow, expandedTimeRange, isInitialLoadRef.current])

  // Fetch identifier options when expanded row or time range changes
  useEffect(() => {
    if (expandedRow) {
      fetchExpandedIdentifierOptions()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedRow, expandedTimeRange, dataSource])

  // Handle time range change in expanded panel
  const handleExpandedTimeRangeChange = (rangeKey: string) => {
    setExpandedTimeRange(rangeKey)
    // Reset zoom when time range changes
    setSharedZoomRange({ min: null, max: null })
  }

  // Reset zoom function
  const handleResetZoom = () => {
    setSharedZoomRange({ min: null, max: null })
    // Reset all chart zooms programmatically
    Object.values(chartRefs.current).forEach((chart: any) => {
      if (chart && chart.zoomX) {
        chart.zoomX()
      }
    })
  }

  // Handler for zoom events - synchronizes zoom across all charts
  const handleChartZoom = (chartContext: any, config: any) => {
    if (config && config.xaxis && config.xaxis.min !== undefined && config.xaxis.max !== undefined) {
      let newMin = config.xaxis.min
      let newMax = config.xaxis.max
      
      // Limit zoom range to available data range
      if (globalDataTimeRange.min !== undefined && newMin < globalDataTimeRange.min) {
        newMin = globalDataTimeRange.min
      }
      if (globalDataTimeRange.max !== undefined && newMax > globalDataTimeRange.max) {
        newMax = globalDataTimeRange.max
      }
      
      const newRange = {
        min: newMin,
        max: newMax
      }
      setSharedZoomRange(newRange)
      
      // Apply zoom to all other charts
      Object.entries(chartRefs.current).forEach(([key, chart]: [string, any]) => {
        if (chart && chart.zoomX && chartContext.w.globals.id !== key) {
          chart.zoomX(newRange.min, newRange.max)
        }
      })
      
      // If range was limited, apply corrected range to current chart after a short delay to avoid loop
      if (newMin !== config.xaxis.min || newMax !== config.xaxis.max) {
        setTimeout(() => {
          if (chartContext && chartContext.zoomX) {
            chartContext.zoomX(newMin, newMax)
          }
        }, 0)
      }
    }
  }

  // Create time range from expandedTimeRange
  // - If row time provided and time range hasn't changed from initial: use row time as end_time
  // - If time range changed by user: use current time as end_time
  // - For custom range: use the custom start and end times directly
  const createTimeRangeFromExpandedTimeRange = (rowTime?: string): { start: string; end: string } => {
    // Check if time range has changed from initial (user changed the filter)
    // Only consider it changed if prevExpandedTimeRangeRef is not empty AND different from current
    const timeRangeChanged = prevExpandedTimeRangeRef.current !== '' && prevExpandedTimeRangeRef.current !== expandedTimeRange
    // Use isInitialLoadRef as the primary indicator for initial load
    // This is set to true when row changes and set to false after first fetch completes
    const isInitialLoad = isInitialLoadRef.current
    
    // Handle custom range
    if (expandedTimeRange && expandedTimeRange.includes(' - ')) {
      const [startStr, endStr] = expandedTimeRange.split(' - ')
      
      // If this is initial load (just opened from table) and rowTime is provided,
      // use rowTime as end_time and calculate start_time from duration
      // OR if time range hasn't changed (user hasn't modified it yet) and rowTime is provided
      if (rowTime && rowTime.trim() !== '' && (isInitialLoad || !timeRangeChanged)) {
        try {
          // Calculate duration from custom range
          const startDateLocal = new Date(startStr.replace(' ', 'T'))
          const endDateLocal = new Date(endStr.replace(' ', 'T'))
          
          if (!Number.isNaN(startDateLocal.getTime()) && !Number.isNaN(endDateLocal.getTime())) {
            const durationMinutes = Math.round((endDateLocal.getTime() - startDateLocal.getTime()) / (60 * 1000))
            
            if (durationMinutes > 0) {
              // Parse row time as end_time
              let parsedRowTime = new Date(rowTime.replace(' ', 'T'))
              if (Number.isNaN(parsedRowTime.getTime())) {
                parsedRowTime = new Date(rowTime.replace(' ', 'T') + '+07:00')
              }
              if (Number.isNaN(parsedRowTime.getTime())) {
                // Fallback: manual parsing
                const [datePart, timePart] = rowTime.split(' ')
                if (datePart && timePart) {
                  const [y, mo, d] = datePart.split('-').map((x) => parseInt(x, 10))
                  const [h, mi, s] = timePart.split(':').map((x) => parseInt(x, 10))
                  parsedRowTime = new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0, s || 0)
                } else {
                  parsedRowTime = new Date()
                }
              }
              
              // Use rowTime as end_time, calculate start_time from duration
              const endDate = parsedRowTime
              const startDate = new Date(endDate.getTime() - durationMinutes * 60 * 1000)
              
              // Add +7 hours for WIB timezone
              const plus7 = 7 * 60 * 60 * 1000
              const startAdj = new Date(startDate.getTime() + plus7)
              const endAdj = new Date(endDate.getTime() + plus7)
              
              return { start: formatToWib(startAdj), end: formatToWib(endAdj) }
            }
          }
        } catch (e) {
          // Fallback to using custom times directly
          console.error('Error calculating from rowTime:', e)
        }
      }
      
      // If time range changed (user modified it) or no rowTime, use custom start and end times directly
      try {
        // Parse as local time first
        const startDateLocal = new Date(startStr.replace(' ', 'T'))
        const endDateLocal = new Date(endStr.replace(' ', 'T'))
        
        if (!Number.isNaN(startDateLocal.getTime()) && !Number.isNaN(endDateLocal.getTime())) {
          // Get local timezone offset
          const localOffsetMinutes = startDateLocal.getTimezoneOffset()
          const wibOffsetMinutes = 0 * 60 // WIB is UTC+7
          
          // Calculate adjustment: if user is in WIB, offsetDiff is 0; otherwise adjust
          const offsetDiffMinutes = localOffsetMinutes - wibOffsetMinutes
          
          // Adjust to represent the same WIB time regardless of user's timezone
          // If user selects "08:00" and is in WIB, it's 08:00 WIB
          // If user selects "08:00" and is in UTC, we need to interpret it as 08:00 WIB (not 08:00 UTC)
          const startDateWib = new Date(startDateLocal.getTime() - offsetDiffMinutes * 60 * 1000)
          const endDateWib = new Date(endDateLocal.getTime() - offsetDiffMinutes * 60 * 1000)
          
          // formatToWib will format it correctly as WIB time string
          return { 
            start: formatToWib(startDateWib), 
            end: formatToWib(endDateWib) 
          }
        }
      } catch (e) {
        // Fallback to relative range logic if parsing fails
        console.error('Error parsing custom time range:', e)
      }
    }
    
    // For relative ranges (Last X minutes), use the original logic
    const minutes = defaultTimeRanges[expandedTimeRange] ?? 1
    
    // Determine end_time:
    // - If row time provided and time range hasn't changed: use row time
    // - Otherwise: use current time
    let endDate: Date
    if (rowTime && !timeRangeChanged) {
      // Parse row time (format: "YYYY-MM-DD HH:mm:ss")
      try {
        let parsedDate = new Date(rowTime.replace(' ', 'T'))
        if (Number.isNaN(parsedDate.getTime())) {
          parsedDate = new Date(rowTime.replace(' ', 'T') + '+07:00')
        }
        if (Number.isNaN(parsedDate.getTime())) {
          // Fallback: manual parsing
          const [datePart, timePart] = rowTime.split(' ')
          if (datePart && timePart) {
            const [y, mo, d] = datePart.split('-').map((x) => parseInt(x, 10))
            const [h, mi, s] = timePart.split(':').map((x) => parseInt(x, 10))
            parsedDate = new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0, s || 0)
          } else {
            parsedDate = new Date()
          }
        }
        endDate = parsedDate
      } catch {
        endDate = new Date()
      }
    } else {
      // Use current time if time range changed or no row time
      endDate = new Date()
    }
    
    // Calculate start_time from end_time minus duration
    const startDate = new Date(endDate.getTime() - minutes * 60 * 1000)
    
    // Add +7 hours for WIB timezone
    const plus7 = 7 * 60 * 60 * 1000
    const startAdj = new Date(startDate.getTime() + plus7)
    const endAdj = new Date(endDate.getTime() + plus7)
    
    return { start: formatToWib(startAdj), end: formatToWib(endAdj) }
  }

  // Fetch stat (chips) from endpoint when a row is selected
  useEffect(() => {
    const fetchExpandedStat = async () => {
      if (!expandedRow) return
      
      // ALWAYS wait for expandedIdentifierOptions to be fetched for current dataSource
      // This ensures we only use valid identifiers for current dataSource
      if (Object.keys(expandedIdentifierOptions).length === 0 || !expandedIdentifierOptionsReadyRef.current) {
        return // Wait for fetchExpandedIdentifierOptions to complete
      }
      
      // Build query params to create a unique key for this fetch
      const rowTime = expandedRow?.time || ''
      const { start, end } = createTimeRangeFromExpandedTimeRange(rowTime)
      const rowIdentifier = expandedRow?.identifier || {}
      
      const queries: Record<string, any> = { 
        start_time: String(start),
        end_time: String(end)
      }
      
      // CRITICAL: Only use identifiers that are valid for the current dataSource
      // expandedIdentifierOptions contains ONLY the valid identifiers for current dataSource
      // We should NEVER use identifiers that are not in expandedIdentifierOptions
      const validIdentifierKeys = Object.keys(expandedIdentifierOptions)
      
      // First, try to use expandedSelectedIdentifiers, but ONLY if they're valid for current dataSource
      for (const [field, value] of Object.entries(expandedSelectedIdentifiers)) {
        // STRICT: Only add if field exists in expandedIdentifierOptions (valid for current dataSource)
        // This prevents using identifiers from previous dataSource (e.g., vm_name for host dataSource)
        if (validIdentifierKeys.includes(field) && field !== 'site' && value && value !== '') {
          queries[field] = value
        }
      }
      
      // Then, fill in any missing valid identifiers from rowIdentifier
      // This ensures we use all valid identifiers for current dataSource
      for (const field of validIdentifierKeys) {
        if (field === 'site') continue // Skip site identifier
        // Skip if already in queries (from expandedSelectedIdentifiers)
        if (queries[field]) continue
        const value = rowIdentifier[field]
        if (value !== undefined && value !== null && value !== '' && value !== '-') {
          queries[field] = value
        }
      }
      
      // Create unique key for this fetch
      const fetchKey = JSON.stringify({
        row: expandedRow,
        dataSource,
        timeRange: expandedTimeRange,
        queries: Object.keys(queries).sort().reduce((acc, k) => {
          acc[k] = queries[k]
          return acc
        }, {} as Record<string, any>)
      })
      
      // Skip if we already fetched stat with the same parameters
      if (lastFetchedStatRowRef.current === expandedRow && lastFetchedStatParamsRef.current === fetchKey) {
        return
      }
      
      // Check if expandedSelectedIdentifiers changed from fetchExpandedIdentifierOptions
      const currentIdentifiers = expandedSelectedIdentifiers
      const prevIdentifiers = prevExpandedSelectedIdentifiersRef.current
      const identifiersChanged = JSON.stringify(prevIdentifiers) !== JSON.stringify(currentIdentifiers)
      
      if (!isInitialLoadRef.current && identifiersChanged) {
        const expectedFromFetch: Record<string, string> = {}
        for (const key of Object.keys(expandedIdentifierOptions)) {
          if (key === 'site') continue
          const value = rowIdentifier[key]
          if (value !== undefined && value !== null && value !== '' && value !== '-') {
            expectedFromFetch[key] = value
          }
        }
        const isFromFetch = JSON.stringify(currentIdentifiers) === JSON.stringify(expectedFromFetch)
        if (isFromFetch && Object.keys(expandedIdentifierOptions).length > 0) {
          prevExpandedSelectedIdentifiersRef.current = currentIdentifiers
          return
        }
      }
      
      // Mark that we're about to fetch stat
      lastFetchedStatRowRef.current = expandedRow
      lastFetchedStatParamsRef.current = fetchKey
      prevExpandedSelectedIdentifiersRef.current = currentIdentifiers
      
      // Only show loading if this is initial load or if we don't have data yet
      // This prevents blinking when updating filters/identifiers
      const isInitialLoad = isInitialLoadRef.current
      const shouldShowLoading = isInitialLoad || !expandedData || expandedData.length === 0
      
      if (shouldShowLoading) {
        setExpandedLoading(true)
      }
      setExpandedError(null)
      // Clear existing data on initial load to prevent showing stale data from previous row
      // For updates (non-initial load), don't clear to avoid blinking - let it update smoothly
      if (isInitialLoad) {
        setExpandedData(null)
        isInitialLoadRef.current = false
        // Set prevExpandedTimeRangeRef after initial load completes
        // This ensures we can detect if user changes time range later
        if (prevExpandedTimeRangeRef.current === '') {
          prevExpandedTimeRangeRef.current = expandedTimeRange
        }
      }
      
      try {
        const endpoint = `overview/detail-component-stat/${encodeURIComponent(APPLICATION)}/${encodeURIComponent(componentName)}/${encodeURIComponent(dataSource)}`
        
        // Encode query values
        const encodedQueries: Record<string, any> = {}
        for (const [key, value] of Object.entries(queries)) {
          encodedQueries[key] = encodeURIComponent(String(value))
        }

        const res = await get<any[]>(endpoint, { queries: encodedQueries, withAuth: true })
        const list = Array.isArray(res.data) ? res.data : []
        setExpandedData(list)
      } catch (e: any) {
        setExpandedError(e?.message || 'Failed to load detail stat')
      } finally {
        // Only clear loading if we set it to true
        if (shouldShowLoading) {
          setExpandedLoading(false)
        }
      }
    }
    fetchExpandedStat()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedRow, dataSource, expandedTimeRange, expandedSelectedIdentifiers, expandedIdentifierOptions])

  // Fetch line data for charts
  useEffect(() => {
    const fetchLine = async () => {
      if (!expandedRow) return
      
      // ALWAYS wait for expandedIdentifierOptions to be fetched for current dataSource
      // This ensures we only use valid identifiers for current dataSource
      if (Object.keys(expandedIdentifierOptions).length === 0 || !expandedIdentifierOptionsReadyRef.current) {
        return // Wait for fetchExpandedIdentifierOptions to complete
      }
      
      // Build query params to create a unique key for this fetch
      const rowTime = expandedRow?.time || ''
      const { start, end } = createTimeRangeFromExpandedTimeRange(rowTime)
      const rowIdentifier = expandedRow?.identifier || {}
      
      const queries: Record<string, any> = {
        start_time: String(start),
        end_time: String(end),
      }
      
      // CRITICAL: Only use identifiers that are valid for the current dataSource
      // expandedIdentifierOptions contains ONLY the valid identifiers for current dataSource
      // We should NEVER use identifiers that are not in expandedIdentifierOptions
      // This prevents using identifiers from previous dataSource (e.g., vm_name for host dataSource)
      const validIdentifierKeys = Object.keys(expandedIdentifierOptions)
      
      // First, try to use expandedSelectedIdentifiers, but ONLY if they're valid for current dataSource
      for (const [field, value] of Object.entries(expandedSelectedIdentifiers)) {
        // STRICT: Only add if field exists in expandedIdentifierOptions (valid for current dataSource)
        if (validIdentifierKeys.includes(field) && field !== 'site' && value && value !== '') {
          queries[field] = value
        }
      }
      
      // Then, fill in any missing valid identifiers from rowIdentifier
      // This ensures we use all valid identifiers for current dataSource
      for (const field of validIdentifierKeys) {
        if (field === 'site') continue // Skip site identifier
        // Skip if already in queries (from expandedSelectedIdentifiers)
        if (queries[field]) continue
        const value = rowIdentifier[field]
        if (value !== undefined && value !== null && value !== '' && value !== '-') {
          queries[field] = value
        }
      }
      
      // Create unique key for this fetch
      const fetchKey = JSON.stringify({
        row: expandedRow,
        dataSource,
        timeRange: expandedTimeRange,
        queries: Object.keys(queries).sort().reduce((acc, k) => {
          acc[k] = queries[k]
          return acc
        }, {} as Record<string, any>)
      })
      
      // Skip if we already fetched line with the same parameters
      if (lastFetchedLineRowRef.current === expandedRow && lastFetchedLineParamsRef.current === fetchKey) {
        return
      }
      
      // Mark that we're about to fetch line
      lastFetchedLineRowRef.current = expandedRow
      lastFetchedLineParamsRef.current = fetchKey
      const isInitialLoad = isInitialLoadRef.current
      if (isInitialLoad) {
        // Clear old data on initial load to prevent showing stale data
        setExpandedLine([])
        isInitialLoadRef.current = false
      }
      try {
        const endpoint = `overview/detail-component-line/${encodeURIComponent(APPLICATION)}/${encodeURIComponent(componentName)}/${encodeURIComponent(dataSource)}`
        
        // Encode query values
        const encodedQueries: Record<string, any> = {}
        for (const [key, value] of Object.entries(queries)) {
          encodedQueries[key] = encodeURIComponent(String(value))
        }

        const res = await get<any>(endpoint, { queries: encodedQueries, withAuth: true })
        // Our API helper typically unwraps to the "data" field already.
        // So res.data is expected to be: { identifier: {...}, data: [...] }
        const payload = res.data
        const list: Array<{ title: string; data: any[]; anomalies?: any[] }> =
          Array.isArray(payload?.data) ? payload.data :
          Array.isArray(payload) ? payload :
          []
        const parsed: Array<{
          title: string; categories: string[]; values: number[];
          points: { x: number; y: number }[]; anomaliesPoints?: { x: number; y: number }[]
        }> = list.map((m) => {
          const categories: string[] = []
          const values: number[] = []
          const points: { x: number; y: number }[] = []
          const anomaliesPoints: { x: number; y: number }[] = []
          for (const dp of m?.data ?? []) {
            const ts = String(dp?.[0] ?? '')
            let val = dp?.[1]
            let num = typeof val === 'number' ? val : parseFloat(String(val).replace('%', ''))
            if (!Number.isFinite(num)) num = 0
            categories.push(ts)
            values.push(num)
            // Robustly parse "YYYY-MM-DD HH:mm:ss" → milliseconds
            const tryIso = ts.replace(' ', 'T') // e.g., 2025-11-11T07:42:50
            let ms = Date.parse(tryIso)
            if (Number.isNaN(ms)) {
              // Try adding explicit WIB offset
              ms = Date.parse(`${tryIso}+07:00`)
            }
            if (Number.isNaN(ms)) {
              // Fallback: manual split
              const [datePart, timePart] = ts.split(' ')
              if (datePart && timePart) {
                const [y, mo, d] = datePart.split('-').map((x) => parseInt(x, 10))
                const [h, mi, s] = timePart.split(':').map((x) => parseInt(x, 10))
                const local = new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0, s || 0)
                ms = local.getTime()
              }
            }
            if (Number.isNaN(ms)) ms = Date.now()
            points.push({ x: ms, y: num })
          }
          // Sort points ascending by time to ensure a single continuous line
          points.sort((a, b) => a.x - b.x)

          // Parse anomalies (timestamp,value) to red scatter points
          for (const dp of m?.anomalies ?? []) {
            const ts = String(dp?.[0] ?? '')
            let val = dp?.[1]
            let num = typeof val === 'number' ? val : parseFloat(String(val).replace('%', ''))
            if (!Number.isFinite(num)) num = 0
            const tryIso = ts.replace(' ', 'T')
            let ms = Date.parse(tryIso)
            if (Number.isNaN(ms)) ms = Date.parse(`${tryIso}+07:00`)
            if (Number.isNaN(ms)) {
              const [datePart, timePart] = ts.split(' ')
              if (datePart && timePart) {
                const [y, mo, d] = datePart.split('-').map((x) => parseInt(x, 10))
                const [h, mi, s] = timePart.split(':').map((x) => parseInt(x, 10))
                const local = new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0, s || 0)
                ms = local.getTime()
              }
            }
            if (Number.isNaN(ms)) ms = Date.now()
            anomaliesPoints.push({ x: ms, y: num })
          }
          anomaliesPoints.sort((a, b) => a.x - b.x)

          return { title: String(m?.title ?? ''), categories, values, points, anomaliesPoints }
        })
        setExpandedLine(parsed)
      } catch {
        setExpandedLine([])
      }
    }
    fetchLine()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedRow, dataSource, expandedTimeRange, expandedSelectedIdentifiers, expandedIdentifierOptions])

  // Keep selected chart metrics in sync with fetched lines
  useEffect(() => {
    if (!expandedLine || expandedLine.length === 0) {
      setSelectedChartTitles([])
      return
    }
    // Sort by anomaly first: metrics with anomaly come first
    const sortedLines = [...expandedLine].sort((a, b) => {
      const aHasAnom = a.anomaliesPoints && a.anomaliesPoints.length > 0
      const bHasAnom = b.anomaliesPoints && b.anomaliesPoints.length > 0
      if (aHasAnom && !bHasAnom) return -1
      if (!aHasAnom && bHasAnom) return 1
      return 0
    })
    const allTitles = sortedLines.map((m) => m.title)
    const minRequired = Math.min(4, allTitles.length)
    // If nothing selected yet → pick up to minRequired (4 or all if <4), prioritizing metrics with anomaly
    if (selectedChartTitles.length === 0) {
      const next = allTitles.slice(0, minRequired)
      setSelectedChartTitles(next)
      return
    }
    // Prune removed metrics if API changed
    let next = selectedChartTitles.filter((t) => allTitles.includes(t))
    // Ensure minimum charts displayed:
    // - If total metrics > 4 → show at least 4
    // - If total metrics ≤ 4 → show all
    // When adding, prioritize metrics with anomaly
    if (next.length < minRequired) {
      const availableTitles = allTitles.filter((t) => !next.includes(t))
      const toAdd = availableTitles.slice(0, minRequired - next.length)
      next = [...next, ...toAdd]
    }
    // Only update when different to avoid loops
    if (next.length !== selectedChartTitles.length || next.some((t, i) => t !== selectedChartTitles[i])) {
      setSelectedChartTitles(next)
    }
  }, [expandedLine])

  // Close metric dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (metricDropdownRef.current && !metricDropdownRef.current.contains(event.target as Node)) {
        setShowMetricPicker(false)
      }
      if (expandedIdentifierDropdownRef.current && !expandedIdentifierDropdownRef.current.contains(event.target as Node)) {
        setShowExpandedIdentifierPicker(false)
      }
    }
    if (showMetricPicker || showExpandedIdentifierPicker) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showMetricPicker, showExpandedIdentifierPicker])

  const toggleSelectedChartTitle = (title: string) => {
    setSelectedChartTitles((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    )
  }

  const displayedLines = React.useMemo(() => {
    if (!expandedLine || expandedLine.length === 0) return []
    if (selectedChartTitles.length === 0) {
      // Sort by anomaly first, then take first 4
      const sorted = [...expandedLine].sort((a, b) => {
        const aHasAnom = a.anomaliesPoints && a.anomaliesPoints.length > 0
        const bHasAnom = b.anomaliesPoints && b.anomaliesPoints.length > 0
        if (aHasAnom && !bHasAnom) return -1
        if (!aHasAnom && bHasAnom) return 1
        return 0
      })
      return sorted.slice(0, Math.min(4, sorted.length))
    }
    const setSel = new Set(selectedChartTitles)
    const filtered = expandedLine.filter((m) => setSel.has(m.title))
    // Sort by anomaly first
    return filtered.sort((a, b) => {
      const aHasAnom = a.anomaliesPoints && a.anomaliesPoints.length > 0
      const bHasAnom = b.anomaliesPoints && b.anomaliesPoints.length > 0
      if (aHasAnom && !bHasAnom) return -1
      if (!aHasAnom && bHasAnom) return 1
      return 0
    })
  }, [expandedLine, selectedChartTitles])

  // Calculate global min and max timestamp from all data points
  const globalDataTimeRange = React.useMemo(() => {
    if (!expandedLine || expandedLine.length === 0) return { min: undefined, max: undefined }
    
    const allXValues: number[] = []
    expandedLine.forEach((m) => {
      if (m.points && m.points.length > 0) {
        allXValues.push(...m.points.map(p => p.x))
      }
      if (m.anomaliesPoints && m.anomaliesPoints.length > 0) {
        allXValues.push(...m.anomaliesPoints.map(p => p.x))
      }
    })
    
    if (allXValues.length === 0) return { min: undefined, max: undefined }
    
    return {
      min: Math.min(...allXValues),
      max: Math.max(...allXValues)
    }
  }, [expandedLine])

  // Aggregation (e.g., Average smoothing)
  type AggregationMode = 'raw' | 'avg'
  const [selectedAggByTitle, setSelectedAggByTitle] = useState<Record<string, AggregationMode>>({})
  const setAggForTitle = (title: string, mode: AggregationMode) => {
    setSelectedAggByTitle((prev) => ({ ...prev, [title]: mode }))
  }
  const movingAverage = (points: { x: number; y: number }[], windowSize = 5): { x: number; y: number }[] => {
    if (!points || points.length === 0) return points
    const half = Math.floor(windowSize / 2)
    const out: { x: number; y: number }[] = []
    for (let i = 0; i < points.length; i++) {
      const start = Math.max(0, i - half)
      const end = Math.min(points.length - 1, i + half)
      let sum = 0
      let count = 0
      for (let j = start; j <= end; j++) {
        sum += points[j].y
        count++
      }
      const avg = count > 0 ? sum / count : points[i].y
      out.push({ x: points[i].x, y: Number.isFinite(avg) ? avg : points[i].y })
    }
    return out
  }

  // Interpolate Y value from smoothed line for a given timestamp X
  const interpolateYFromLine = (targetX: number, smoothedLine: { x: number; y: number }[]): number => {
    if (!smoothedLine || smoothedLine.length === 0) return 0
    
    // Find exact match first
    const exactMatch = smoothedLine.find(p => p.x === targetX)
    if (exactMatch) return exactMatch.y
    
    // Find the two points that bracket targetX
    let leftIdx = -1
    let rightIdx = -1
    
    for (let i = 0; i < smoothedLine.length - 1; i++) {
      if (smoothedLine[i].x <= targetX && smoothedLine[i + 1].x >= targetX) {
        leftIdx = i
        rightIdx = i + 1
        break
      }
    }
    
    // If targetX is before first point, return first Y
    if (leftIdx === -1 && targetX < smoothedLine[0].x) {
      return smoothedLine[0].y
    }
    
    // If targetX is after last point, return last Y
    if (rightIdx === -1 && targetX > smoothedLine[smoothedLine.length - 1].x) {
      return smoothedLine[smoothedLine.length - 1].y
    }
    
    // Linear interpolation
    if (leftIdx >= 0 && rightIdx >= 0) {
      const left = smoothedLine[leftIdx]
      const right = smoothedLine[rightIdx]
      const dx = right.x - left.x
      if (dx === 0) return left.y
      const t = (targetX - left.x) / dx
      return left.y + (right.y - left.y) * t
    }
    
    // Fallback: find nearest point
    let nearest = smoothedLine[0]
    let minDist = Math.abs(smoothedLine[0].x - targetX)
    for (const p of smoothedLine) {
      const dist = Math.abs(p.x - targetX)
      if (dist < minDist) {
        minDist = dist
        nearest = p
      }
    }
    return nearest.y
  }

  return (
    <div className="detail-component-page">
      {/* Breadcrumb Navigation */}
      <div className="detail-component-breadcrumb">
        <Link href="/dashboard/overview-qcash-flow" className="detail-component-breadcrumb-link">
          Overview QCash Flow
        </Link>
        <span className="detail-component-breadcrumb-separator"> &gt; </span>
        <span className="detail-component-breadcrumb-current">{formatComponentName(componentName)} QCASH Components</span>
      </div>

      {/* Page Title
      <h1 className="detail-component-title">Detail Component</h1> */}

      {/* Introduction Text and Controls */}
      <div className="detail-component-controls">
        <div className="detail-component-intro-text">
          Real-time monitoring of QCash applications with trends update every 30 seconds to show system performance changes.
        </div>
        <div className="detail-component-controls-right">
          <DropdownTime
            timeRanges={defaultTimeRanges}
            onRangeChange={handleChangeTimeRange}
            selectedRange={selectedRange}
            useFixedPosition
            alignRight
          />
          <div className="relative" ref={autoRefreshDropdownRef}>
            <div className="flex bg-blue-600 hover:bg-blue-700 rounded-md overflow-hidden">
              {/* Left section - Refresh Now */}
              <button
                onClick={handleRefreshNow}
                className="px-3 py-2 text-sm font-medium transition-colors text-white flex items-center gap-2 hover:bg-blue-700"
                title="Refresh data now"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Auto Refresh
              </button>
              
              {/* Divider */}
              <div className="w-px bg-blue-500"></div>
              
              {/* Right section - Dropdown */}
              <button
                onClick={() => setShowAutoRefreshDropdown(!showAutoRefreshDropdown)}
                className="px-3 py-2 text-sm font-medium transition-colors text-white hover:bg-blue-700"
                title="Auto Refresh Settings"
              >
                <svg className={`w-4 h-4 transition-transform ${showAutoRefreshDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
            
            {showAutoRefreshDropdown && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                <div className="p-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoRefresh}
                      onChange={handleToggleAutoRefresh}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Auto Refresh</span>
                  </label>
                  
                  <div className="mt-3">
                    <div className="text-xs text-gray-500 font-medium mb-2">REFRESH INTERVAL</div>
                    <div className="space-y-1">
                      {Object.keys(refreshIntervals).map((interval) => (
                        <button
                          key={interval}
                          onClick={() => handleRefreshIntervalChange(interval)}
                          className={`w-full text-left px-2 py-1 text-sm rounded hover:bg-gray-100 ${
                            refreshInterval === refreshIntervals[interval] ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                          }`}
                        >
                          {interval}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Monitoring Cards */}
      <div className="detail-component-panel detail-component-cards-panel">
        <div className="detail-component-cards">
          {cardsLoading
            ? Array.from({ length: Math.max(monitoringCards.length || 8, 8) }).map((_, idx) => (
                <div key={`card-skel-${idx}`} className="detail-component-card" style={{ borderLeftColor: 'rgba(148,163,184,.3)' }}>
                  <div className="detail-component-card-header">
                    <div className="detail-component-card-icon" style={{ borderColor: 'rgba(148,163,184,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div className="detail-component-skeleton-bar" style={{ width: 28, height: 28, borderRadius: 6 }}></div>
                    </div>
                    <div className="detail-component-skeleton-bar detail-component-skel-w-lg"></div>
                  </div>
                  <div className="detail-component-card-content">
                    <div className="detail-component-card-metrics">
                      <div className="detail-component-card-metric" style={{ width: '100%' }}>
                        <div className="detail-component-skeleton-bar detail-component-skel-w-md"></div>
                      </div>
                      <div className="detail-component-card-metric" style={{ width: '100%' }}>
                        <div className="detail-component-skeleton-bar detail-component-skel-w-sm"></div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            : monitoringCards.map((card) => (
                <div
                  key={card.id}
                  className={`detail-component-card ${dataSource === card.name ? 'detail-component-card-selected' : ''}`}
                  style={{ 
                    borderLeftColor: dataSource === card.name ? '#4A90E2' : card.borderColor,
                  }}
                  onClick={() => handleCardClick(card.name)}
                >
                  <div className="detail-component-card-header">
                    <div className="detail-component-card-icon">
                      <img 
                        src={card.icon} 
                        alt={card.name} 
                        className="detail-component-card-icon-original"
                      />
                    </div>
                    <h3 className="detail-component-card-title">{humanize(card.name)}</h3>
                  </div>
                  <div className="detail-component-card-content">
                    <div className="detail-component-card-metrics">
                      <div className="detail-component-card-metric">
                        <span className="detail-component-card-metric-label">
                          {/* <img src="/assets/dashboard/overview-qcash/unit.png" alt="Unit" className="detail-component-metric-icon" /> */}
                          Units monitored
                        </span>
                        <span className="detail-component-card-metric-value">{card.unitsMonitored}</span>
                      </div>
                      <div className="detail-component-card-metric">
                        <span className="detail-component-card-metric-label">Units Anomaly</span>
                        <span className={`detail-component-card-metric-value ${card.unitAnomaly > 0 ? 'detail-component-card-metric-value-anomaly' : ''}`}>
                          {card.unitAnomaly}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
        </div>
      </div>

      {/* Units Table */}
      <div className="detail-component-panel detail-component-table-panel">
        <div className="detail-component-table-section">
        <div className="detail-component-table-header">
          <h2 className="detail-component-table-title">{totalUnits} Anomaly Record</h2>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              className="detail-component-data-source-select"
              onClick={() => setShowFilterModal(true)}
              title="Filter"
            >
              Filter
            </button>
            <select
              className="detail-component-data-source-select"
              value={dataSource}
              onChange={(e) => handleDataSourceChange(e.target.value)}
            >
              {monitoringCards.map((card) => (
                <option key={card.id} value={card.name}>{humanize(card.name)}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="detail-component-table-wrapper">
          <table className="detail-component-table">
            <thead>
              <tr>
                <th
                  className="detail-component-table-th"
                  onClick={() => handleSort('time')}
                >
                  Time
                  {getSortIcon('time')}
                </th>
                {identifierKeys.map((ik) => (
                  <th
                    key={ik}
                    className="detail-component-table-th"
                    onClick={() => handleSort(ik)}
                  >
                    {humanize(ik)}
                    {getSortIcon(ik)}
                  </th>
                ))}
                {metricKeys.map((mk) => (
                  <th
                    key={mk}
                    className="detail-component-table-th"
                    onClick={() => handleSort(mk)}
                  >
                    {humanize(mk)}
                    {getSortIcon(mk)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: Math.min(pageSize, 10) }).map((_, rIdx) => (
                  <tr key={`sk-${rIdx}`} className="detail-component-table-tr">
                    <td className="detail-component-table-td">
                      <div className="detail-component-skeleton-bar detail-component-skel-w-lg"></div>
                    </td>
                    {identifierKeys.map((ik, cIdx) => (
                      <td key={`sk-${rIdx}-${ik}`} className={`detail-component-table-td ${cIdx === 0 ? 'detail-component-table-td-name' : ''}`}>
                        <div className={`detail-component-skeleton-bar ${cIdx % 3 === 0 ? 'detail-component-skel-w-lg' : cIdx % 3 === 1 ? 'detail-component-skel-w-md' : 'detail-component-skel-w-sm'}`}></div>
                      </td>
                    ))}
                    {metricKeys.map((mk, cIdx) => (
                      <td key={`sk-${rIdx}-${mk}`} className="detail-component-table-td">
                        <div className={`detail-component-skeleton-bar ${cIdx % 4 === 0 ? 'detail-component-skel-w-xl' : cIdx % 4 === 1 ? 'detail-component-skel-w-lg' : cIdx % 4 === 2 ? 'detail-component-skel-w-md' : 'detail-component-skel-w-sm'}`}></div>
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td className="detail-component-table-td" colSpan={Math.max(colCount, 1)}>{error}</td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td className="detail-component-table-td" colSpan={Math.max(colCount, 1)} style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                      <div style={{ color: '#6B7280', fontSize: 14 }}>No data available for current page</div>
                      {/* Only show View Details button if there's data (even if no anomaly) */}
                      {totalRows > 0 && rawRows.length > 0 && (
                        <button
                          className="detail-component-data-source-select"
                          onClick={() => {
                            // Use the first row from rawRows to open expand panel
                            const firstRow = rawRows[0]
                            if (firstRow) {
                              setExpandedRow(firstRow)
                            }
                          }}
                          style={{ marginTop: 8 }}
                        >
                          View Details
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
              paginatedRows.map((row, index) => (
                <tr
                  key={index}
                  className="detail-component-table-tr"
                  onClick={() => setExpandedRow(row)}
                >
                  <td className="detail-component-table-td">{row?.time ?? '-'}</td>
                  {identifierKeys.map(ik => (
                    <td key={ik} className={`detail-component-table-td ${ik === identifierKeys[0] ? 'detail-component-table-td-name' : ''}`}>
                      {row?.identifier?.[ik] ?? '-'}
                    </td>
                  ))}
                  {metricKeys.map(mk => {
                    const sevRaw = row?.severity ? row.severity[mk] : undefined
                    const sev = typeof sevRaw === 'number' ? sevRaw : parseInt(String(sevRaw ?? 0), 10)
                    const sevClass = sev === 3 ? 'detail-component-severity-3' : sev === 2 ? 'detail-component-severity-2' : sev === 1 ? 'detail-component-severity-1' : ''
                    const cellVal = row?.value ? (typeof row.value[mk] === 'number' ? row.value[mk] : row.value[mk] ?? '-') : '-'
                    return (
                      <td key={mk} className="detail-component-table-td">
                        <span className={sevClass}>{cellVal}</span>
                      </td>
                    )
                  })}
                </tr>
              )))}
            </tbody>
          </table>
        </div>
        {/* Pagination Controls */}
        <div className="detail-component-pagination">
          <div className="detail-component-page-size">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => handleChangePageSize(parseInt(e.target.value))}
            >
              {[10, 20, 50, 100].map(v => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
            <span className="detail-component-range">{rangeStart}-{rangeEnd} of {filteredTotalRows} rows</span>
          </div>
          <div className="detail-component-page-nav">
            <button className={`detail-component-page-btn ${page === 1 ? 'disabled' : ''}`} onClick={handlePrevPage} disabled={page === 1}>
              Previous
            </button>
            <input
              aria-label="Current page"
              className="detail-component-page-index-input"
              value={pageInput}
              onChange={(e) => handlePageInputChange(e.target.value)}
              onBlur={commitPageInput}
              onKeyDown={(e) => { if (e.key === 'Enter') commitPageInput() }}
              inputMode="numeric"
              pattern="[0-9]*"
            />
            <span className="detail-component-page-total">of {filteredTotalPages}</span>
            <button className={`detail-component-page-btn ${page >= filteredTotalPages ? 'disabled' : ''}`} onClick={handleNextPage} disabled={page >= filteredTotalPages}>
              Next
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Expand Panel */}
      {expandedRow && (
        <div
          className="detail-expand-backdrop"
          onClick={closeExpanded}
        >
          <div
            className="detail-expand-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="detail-expand-header">
              <div className="detail-expand-title">
                {(() => {
                  // Prefer display_identifier from stat response
                  if (Array.isArray(expandedData) && expandedData.length > 0) {
                    const displayIdentifier = expandedData[0]?.identifier?.display_identifier
                    if (displayIdentifier) {
                      return String(displayIdentifier)
                    }
                  }
                  // Fallback to first identifier from row
                  const idVals = identifierKeys.map((k) => expandedRow?.identifier?.[k]).filter(Boolean)
                  return idVals.length ? String(idVals[0]) : 'Detail Panel'
                })()}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <DropdownTime
                  timeRanges={defaultTimeRanges}
                  onRangeChange={handleExpandedTimeRangeChange}
                  selectedRange={expandedTimeRange}
                  useFixedPosition
                  alignRight
                  buttonClassName="detail-component-data-source-select"
                />
                <div className="relative" ref={expandedIdentifierDropdownRef}>
                  <button
                    className="detail-component-data-source-select"
                    onClick={() => setShowExpandedIdentifierPicker(!showExpandedIdentifierPicker)}
                    title="Filter by identifier"
                  >
                    Identifier
                  </button>
                  {showExpandedIdentifierPicker && (() => {
                    const identifierKeys = Object.keys(expandedIdentifierOptions)
                    
                    // Show all identifier fields except 'site'
                    const fieldsToShow = identifierKeys.filter(key => key !== 'site')
                    
                    if (fieldsToShow.length === 0) {
                      return null
                    }
                    
                    const handleValueChange = (fieldKey: string, value: string) => {
                      const currentValue = expandedSelectedIdentifiers[fieldKey] || ''
                      if (currentValue === value) {
                        // If clicking the same value, deselect it
                        const newFilters = { ...expandedSelectedIdentifiers }
                        delete newFilters[fieldKey]
                        // Clear old data when identifier changes to prevent showing stale data
                        setExpandedData(null)
                        setExpandedLine([])
                        // Reset fetch tracking to force new fetch
                        lastFetchedStatRowRef.current = null
                        lastFetchedStatParamsRef.current = ''
                        lastFetchedLineRowRef.current = null
                        lastFetchedLineParamsRef.current = ''
                        setExpandedSelectedIdentifiers(newFilters)
                      } else {
                        // Select the new value
                        // Clear old data when identifier changes to prevent showing stale data
                        setExpandedData(null)
                        setExpandedLine([])
                        // Reset fetch tracking to force new fetch
                        lastFetchedStatRowRef.current = null
                        lastFetchedStatParamsRef.current = ''
                        lastFetchedLineRowRef.current = null
                        lastFetchedLineParamsRef.current = ''
                        setExpandedSelectedIdentifiers({
                          ...expandedSelectedIdentifiers,
                          [fieldKey]: value
                        })
                      }
                    }
                    
                    // Dynamic width based on number of columns
                    const numColumns = fieldsToShow.length
                    const dynamicWidth = Math.min(numColumns * 300, 900) // Max 900px, 300px per column
                    
                    return (
                      <div
                        className="absolute right-0 mt-1"
                        style={{ width: dynamicWidth, maxWidth: '95vw', background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 12, zIndex: 1400, padding: 20 }}
                      >
                        <div style={{ color: '#111827', fontSize: 18, fontWeight: 700, textAlign: 'center', marginBottom: 16 }}>
                          Filter by Identifier
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${numColumns}, 1fr)`, gap: 16 }}>
                          {fieldsToShow.map((fieldKey) => {
                            const allFieldValues = expandedIdentifierOptions[fieldKey] || []
                            const selectedValue = expandedSelectedIdentifiers[fieldKey] || ''
                            const searchValue = expandedIdentifierSearch[fieldKey] || ''
                            
                            // Filter field values based on search
                            let fieldValues = searchValue
                              ? allFieldValues.filter((v) => String(v).toLowerCase().includes(searchValue.toLowerCase()))
                              : allFieldValues
                            
                            // Sort: selected value first, then others
                            if (selectedValue) {
                              fieldValues = [
                                ...fieldValues.filter(v => String(v) === selectedValue),
                                ...fieldValues.filter(v => String(v) !== selectedValue)
                              ]
                            }
                            
                            return (
                              <div key={fieldKey} style={{ color: '#111827' }}>
                                <div style={{ fontWeight: 700, marginBottom: 8 }}>{humanize(fieldKey)}</div>
                                {selectedValue && (
                                  <div style={{ color: '#6B7280', fontSize: 12, marginBottom: 8 }}>
                                    Selected: {selectedValue}
                                  </div>
                                )}
                                <input
                                  value={searchValue}
                                  onChange={(e) => setExpandedIdentifierSearch({ ...expandedIdentifierSearch, [fieldKey]: e.target.value })}
                                  placeholder={`Search ${humanize(fieldKey)}`}
                                  style={{ width: '100%', padding: '8px 10px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 6, color: '#111827', marginBottom: 8 }}
                                />
                                <div style={{ maxHeight: 180, overflow: 'auto', paddingRight: 4 }}>
                                  {fieldValues.length > 0 ? (
                                    fieldValues.map((value) => (
                                      <div key={value} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                        <input
                                          type="radio"
                                          name={`identifier-${fieldKey}`}
                                          checked={selectedValue === value}
                                          onChange={() => handleValueChange(fieldKey, value)}
                                        />
                                        <span>{value}</span>
                                      </div>
                                    ))
                                  ) : (
                                    <div style={{ color: '#6B7280', fontSize: 12, padding: '8px 0' }}>No results found</div>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                        {Object.keys(expandedSelectedIdentifiers).length > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                            <button
                              className="detail-component-data-source-select"
                              onClick={() => {
                                setExpandedSelectedIdentifiers({})
                                setExpandedIdentifierSearch({})
                              }}
                            >
                              Clear
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })()}
                </div>
                <div className="relative" ref={metricDropdownRef}>
                  <button
                    className="detail-component-data-source-select"
                    onClick={() => setShowMetricPicker(!showMetricPicker)}
                    title="Choose metrics to display"
                  >
                    Metrics
                  </button>
                  {showMetricPicker && (
                    <div
                      className="absolute right-0 mt-1"
                      style={{ width: 260, background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, zIndex: 1400 }}
                    >
                      <div style={{ padding: 10, color: '#111827' }}>
                        <div style={{ fontWeight: 700, marginBottom: 6 }}>Select Metrics</div>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                          <button
                            className="detail-component-data-source-select"
                            onClick={() => setSelectedChartTitles(expandedLine.map((m) => m.title))}
                          >
                            Select All
                          </button>
                          <button
                            className="detail-component-data-source-select"
                            onClick={() => setSelectedChartTitles([])}
                          >
                            Clear
                          </button>
                        </div>
                        <div style={{ maxHeight: 220, overflow: 'auto', paddingRight: 4 }}>
                          {[...expandedLine]
                            .sort((a, b) => a.title.localeCompare(b.title))
                            .map((m) => (
                              <label key={m.title} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                <input
                                  type="checkbox"
                                  checked={selectedChartTitles.includes(m.title)}
                                  onChange={() => toggleSelectedChartTitle(m.title)}
                                />
                                <span>{humanize(m.title)}</span>
                              </label>
                            ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                {/* {sharedZoomRange.min !== null && sharedZoomRange.max !== null && (
                  <button
                    className="detail-component-data-source-select"
                    onClick={handleResetZoom}
                    title="Reset zoom to show all data"
                  >
                    Reset Zoom
                  </button>
                )} */}
                <button className="detail-expand-close" onClick={closeExpanded} title="Close">
                  <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="detail-expand-badges">
              {expandedLoading ? (
                // Loading skeleton for badges
                Array.from({ length: 8 }).map((_, i) => (
                  <span
                    key={i}
                    className="detail-expand-badge"
                    style={{
                      color: 'transparent',
                      borderColor: 'rgba(148,163,184,.3)',
                      backgroundColor: 'rgba(148,163,184,.1)',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: '-100%',
                        width: '100%',
                        height: '100%',
                        background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                        animation: 'shimmer 1.5s infinite'
                      }}
                    />
                    Loading...
                  </span>
                ))
              ) : (
                (() => {
                  // Prefer stat from endpoint; fallback to clicked row
                  const base = Array.isArray(expandedData) && expandedData.length ? expandedData[0] : expandedRow
                  const val = base?.value ?? {}
                  const sevMap = base?.severity ?? {}
                  const getColor = (sevRaw: any) => {
                    const sev = typeof sevRaw === 'number' ? sevRaw : parseInt(String(sevRaw ?? 0), 10)
                    if (sev === 3) return { text: '#FE3839', border: 'rgba(254,56,57,.35)', bg: 'rgba(254,56,57,.10)' }
                    if (sev === 2) return { text: '#FFB302', border: 'rgba(255,179,2,.35)', bg: 'rgba(255,179,2,.10)' }
                    if (sev === 1) return { text: '#FBE83A', border: 'rgba(251,232,58,.35)', bg: 'rgba(251,232,58,.10)' }
                    return { text: '#57F000', border: 'rgba(87,240,0,.3)', bg: 'rgba(87,240,0,.1)' }
                  }
                  const entries = Object.keys(val).map((k) => ({ k, v: val[k] }))
                  return entries.map(({ k, v }, i) => {
                    const col = getColor(sevMap?.[k])
                    return (
                      <span key={i} className="detail-expand-badge" style={{ color: col.text, borderColor: col.border, backgroundColor: col.bg }}>
                        {humanize(k)} {typeof v === 'number' ? v.toFixed(2) : String(v)}
                      </span>
                    )
                  })
                })()
              )}
            </div>

            <div className="detail-expand-content">
              <div 
                key={`grid-${expandedChartIndices.size > 0 ? `expanded-${Array.from(expandedChartIndices).sort().join('-')}` : 'normal'}`}
                className="detail-expand-grid"
                style={{
                  gridTemplateColumns: '1fr 1fr',
                  gridAutoFlow: 'row'
                }}
              >
                {expandedLoading ? (
                  // Loading skeleton for charts
                  [0, 1, 2, 3].map((i) => (
                    <div key={i} className="detail-expand-card" style={{ position: 'relative', overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <div
                            style={{
                              width: 120,
                              height: 32,
                              backgroundColor: 'rgba(148,163,184,.2)',
                              borderRadius: 6,
                              position: 'relative',
                              overflow: 'hidden'
                            }}
                          >
                            <div
                              style={{
                                position: 'absolute',
                                top: 0,
                                left: '-100%',
                                width: '100%',
                                height: '100%',
                                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                                animation: 'shimmer 1.5s infinite'
                              }}
                            />
                          </div>
                          <div
                            style={{
                              width: 80,
                              height: 32,
                              backgroundColor: 'rgba(148,163,184,.2)',
                              borderRadius: 6,
                              position: 'relative',
                              overflow: 'hidden'
                            }}
                          >
                            <div
                              style={{
                                position: 'absolute',
                                top: 0,
                                left: '-100%',
                                width: '100%',
                                height: '100%',
                                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                                animation: 'shimmer 1.5s infinite'
                              }}
                            />
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          width: '100%',
                          height: 220,
                          backgroundColor: 'rgba(148,163,184,.1)',
                          borderRadius: 8,
                          position: 'relative',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: '-100%',
                            width: '100%',
                            height: '100%',
                            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                            animation: 'shimmer 1.5s infinite'
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : displayedLines.length > 0 ? (
                  displayedLines.map((m, idx) => {
                      const hasAnom = (m.anomaliesPoints && m.anomaliesPoints.length > 0)
                      const allTitles = expandedLine.map((x) => x.title)
                      const aggMode: AggregationMode = selectedAggByTitle[m.title] || 'raw'
                      const mainSeriesPoints = aggMode === 'avg' 
                        ? movingAverage(m.points, 5).map(point => ({ 
                            ...point, 
                            y: parseFloat(point.y.toFixed(2)) 
                          }))
                        : m.points.map(point => ({ 
                            ...point, 
                            y: parseFloat(point.y.toFixed(2)) 
                          }))
                      // When in avg mode, anomaly points should follow the smoothed line
                      const anomalySeriesPoints = (m.anomaliesPoints || []).map(anomalyPoint => {
                        if (aggMode === 'avg') {
                          // Interpolate Y value from smoothed line at anomaly timestamp
                          const interpolatedY = interpolateYFromLine(anomalyPoint.x, mainSeriesPoints)
                          return {
                            x: anomalyPoint.x,
                            y: parseFloat(interpolatedY.toFixed(2))
                          }
                        } else {
                          // Raw mode: use original anomaly Y value
                          return {
                            ...anomalyPoint,
                            y: parseFloat(anomalyPoint.y.toFixed(2))
                          }
                        }
                      })
                      
                      // Calculate min and max value from all data points
                      const allYValues = [
                        ...mainSeriesPoints.map(p => p.y),
                        ...anomalySeriesPoints.map(p => p.y)
                      ]
                      const minValue = allYValues.length > 0 ? Math.min(...allYValues) : 0
                      const maxValue = allYValues.length > 0 ? Math.max(...allYValues) : 0
                      
                      // Configure yaxis: if max <= 10, set min: 0, max: 10; otherwise set min to minValue - 20%
                      const yaxisConfig: any = {
                        labels: { 
                          style: { colors: '#cbd5e1' },
                          formatter: (value: number) => {
                            if (typeof value === 'number') {
                              return Math.round(value).toFixed(2)
                            }
                            return String(value)
                          }
                        }
                      }
                      if (maxValue <= 10) {
                        yaxisConfig.min = 0
                        yaxisConfig.max = 10
                      } else {
                        // For values > 10, set min to minValue minus 20% of minValue
                        yaxisConfig.min = minValue - (minValue * 0.2)
                      }
                      
                      const chartId = `chart-${m.title}-${idx}`
                      const chartOptions = {
                        chart: { 
                          type: 'line', 
                          animations: { enabled: true }, 
                          foreColor: '#cbd5e1', 
                          parentHeightOffset: 0,
                          id: chartId,
                          zoom: {
                            enabled: true,
                            type: 'x',
                            autoScaleYaxis: false,
                            mouseWheel: {
                              enabled: false
                            }
                          },
                          events: {
                            zoomed: (chartContext: any, config: any) => {
                              handleChartZoom(chartContext, config)
                            }
                          },
                          toolbar: {
                            tools: {
                              reset: false
                            }
                          }
                        },
                        xaxis: { 
                          type: 'datetime', 
                          labels: { datetimeUTC: false, style: { colors: '#cbd5e1' } },
                          min: sharedZoomRange.min ?? globalDataTimeRange.min,
                          max: sharedZoomRange.max ?? globalDataTimeRange.max
                        },
                        yaxis: yaxisConfig,
                        stroke: { curve: 'smooth', width: 2 },
                        colors: hasAnom ? ['#4A90E2', '#FE3839'] : ['#4A90E2'],
                        // Show markers on main line (size 4) and anomaly points (size 6)
                        markers: hasAnom ? { size: [1, 6], hover: { sizeOffset: 2 } } : { size: 1, hover: { sizeOffset: 2 } },
                        grid: { borderColor: '#1e293b' },
                        legend: { show: false },
                        tooltip: { 
                          theme: 'dark', 
                          fixed: { enabled: false },
                          shared: false,
                          intersect: false,
                          x: {
                            format: 'dd MMM HH:mm:ss'
                          },
                          y: {
                            formatter: (value: number) => {
                              return typeof value === 'number' ? value.toFixed(2) : String(value)
                            }
                          }
                        },
                      } as any
                      const isExpanded = expandedChartIndices.has(idx)
                      const cardStyle: React.CSSProperties = {}
                      if (isExpanded) {
                        cardStyle.gridColumn = '1 / -1'
                        cardStyle.width = '100%'
                      }
                      return (
                        <div 
                          key={`chart-${m.title}-${idx}-${isExpanded ? 'expanded' : 'normal'}`}
                          className="detail-expand-card"
                          style={cardStyle}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <select
                                value={m.title}
                                onChange={(e) => {
                                  const nextTitle = e.target.value
                                  // replace the title at position idx in selectedChartTitles
                                  setSelectedChartTitles((prev) => {
                                    if (!prev.length) return [nextTitle]
                                    const copy = [...prev]
                                    // find current index position of this card by mapping displayedLines titles to prev
                                    const currentTitle = m.title
                                    const i = copy.indexOf(currentTitle)
                                    if (i >= 0) copy[i] = nextTitle
                                    else {
                                      // if not found, replace at same idx if exists
                                      if (idx < copy.length) copy[idx] = nextTitle
                                      else copy.push(nextTitle)
                                    }
                                    return Array.from(new Set(copy))
                                  })
                                }}
                                className="detail-component-data-source-select"
                              >
                                {allTitles
                                  // hide metrics already used by other visible charts, but keep current
                                  .filter((t) => t === m.title || !selectedChartTitles.includes(t))
                                  .map((t) => (
                                  <option key={t} value={t}>{humanize(t)}</option>
                                ))}
                              </select>
                              <select
                                value={aggMode}
                                onChange={(e) => setAggForTitle(m.title, e.target.value as AggregationMode)}
                                className="detail-component-data-source-select"
                              >
                                <option value="raw">Raw</option>
                                <option value="avg">Average</option>
                              </select>
                            </div>
                            <button
                              onClick={() => {
                                setExpandedChartIndices((prev) => {
                                  const newSet = new Set(prev)
                                  if (newSet.has(idx)) {
                                    newSet.delete(idx)
                                  } else {
                                    newSet.add(idx)
                                  }
                                  return newSet
                                })
                              }}
                              className="detail-component-data-source-select"
                              title={isExpanded ? "Kecilkan grafik" : "Perlebar grafik"}
                              style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: 4,
                                padding: '4px 8px',
                                minWidth: 'auto'
                              }}
                            >
                              {isExpanded ? (
                                <>
                                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
                                  </svg>
                                  <span style={{ fontSize: '12px' }}>Kecilkan</span>
                                </>
                              ) : (
                                <>
                                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                                  </svg>
                                  <span style={{ fontSize: '12px' }}>Perlebar</span>
                                </>
                              )}
                            </button>
                          </div>
                          {m.points.length > 0 ? (
                            <ApexChart
                              key={`chart-${m.title}-${aggMode}-${sharedZoomRange.min}-${sharedZoomRange.max}`}
                              options={chartOptions}
                              series={[
                                { name: humanize(m.title), type: 'line', data: mainSeriesPoints },
                                ...(hasAnom
                                  ? [{
                                      name: 'Anomaly',
                                      type: 'scatter',
                                      data: anomalySeriesPoints.map(p => ({ x: p.x, y: p.y })),
                                    }]
                                  : []),
                              ] as any}
                              type="line"
                              height={220}
                              width="100%"
                              onDataPointSelection={(e: any, chartContext: any, config: any) => {}}
                              onMounted={(chart: any) => {
                                if (chart) {
                                  chartRefs.current[chartId] = chart
                                  // Prevent mousewheel zoom
                                  const chartElement = chart.wrapper.el
                                  if (chartElement) {
                                    const preventWheelZoom = (e: WheelEvent) => {
                                      e.preventDefault()
                                      e.stopPropagation()
                                    }
                                    chartElement.addEventListener('wheel', preventWheelZoom, { passive: false })
                                    // Store cleanup function
                                    ;(chart as any)._preventWheelZoom = () => {
                                      chartElement.removeEventListener('wheel', preventWheelZoom)
                                    }
                                  }
                                }
                              }}
                            />
                          ) : (
                            <div className="detail-expand-placeholder" />
                          )}
                        </div>
                      )
                    })
                  ) : (
                    [0, 1, 2, 3].map((i) => (
                      <div key={i} className="detail-expand-card">
                        <h4>&nbsp;</h4>
                        <div className="detail-expand-placeholder" />
                      </div>
                    ))
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
      {showFilterModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', width: 900, maxWidth: '95vw', borderRadius: 12, padding: 20 }}>
            <div style={{ color: '#111827', fontSize: 18, fontWeight: 700, textAlign: 'center', marginBottom: 16 }}>Multiple Filter</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              {/* Anomaly */}
              <div style={{ color: '#111827' }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>Anomaly</div>
                <div style={{ color: '#6B7280', fontSize: 12, marginBottom: 8 }}>
                  Selected Anomalies: {selectedAnomalies.length}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    checked={selectedAnomalies.length === 0}
                    onChange={(e) => setSelectedAnomalies([])}
                  />
                  <span>All Anomalies</span>
                </div>
                <div style={{ maxHeight: 180, overflow: 'auto', paddingRight: 4 }}>
                  {metricsOptions.map((m) => (
                    <div key={m} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <input
                        type="checkbox"
                        checked={selectedAnomalies.includes(m)}
                        onChange={() => setSelectedAnomalies(toggleArrayValue(selectedAnomalies, m))}
                      />
                      <span>{humanize(m)}</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Severity */}
              <div style={{ color: '#111827' }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>Severity</div>
                <div style={{ color: '#6B7280', fontSize: 12, marginBottom: 8 }}>
                  Selected Severities: {selectedSeverities.length}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    checked={selectedSeverities.length === 0}
                    onChange={() => setSelectedSeverities([])}
                  />
                  <span>All Severities</span>
                </div>
                <div style={{ maxHeight: 180, overflow: 'auto', paddingRight: 4 }}>
                  {(backendSeverityOptions.length ? backendSeverityOptions : []).map((sv) => (
                    <div key={sv} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <input
                        type="checkbox"
                        checked={selectedSeverities.includes(sv)}
                        onChange={() => setSelectedSeverities(toggleArrayValue(selectedSeverities, sv))}
                      />
                      <span>{severityMap[sv] ?? sv}</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Site */}
              <div style={{ color: '#111827' }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>Site</div>
                <div style={{ color: '#6B7280', fontSize: 12, marginBottom: 8 }}>
                  Selected Site: {selectedSites.length}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    checked={selectedSites.length === 0}
                    onChange={() => setSelectedSites([])}
                  />
                  <span>All Site</span>
                </div>
                <div style={{ maxHeight: 180, overflow: 'auto', paddingRight: 4 }}>
                  {siteOptions.map((st) => (
                    <div key={st} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <input
                        type="checkbox"
                        checked={selectedSites.includes(st)}
                        onChange={() => setSelectedSites(toggleArrayValue(selectedSites, st))}
                      />
                      <span>{st}</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Other Identifier Filters - displayed inline */}
              {otherIdentifierFields.map((fieldKey) => {
                const fieldOptions = getFilteredIdentifierOptions(fieldKey)
                const selectedValues = selectedIdentifiers[fieldKey] || []
                const searchValue = identifierSearch[fieldKey] || ''
                const humanizedFieldName = fieldKey.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
                
                return (
                  <div key={fieldKey} style={{ color: '#111827' }}>
                    <div style={{ fontWeight: 700, marginBottom: 8 }}>{humanizedFieldName}</div>
                    <div style={{ color: '#6B7280', fontSize: 12, marginBottom: 8 }}>
                      Selected {humanizedFieldName}: {selectedValues.length}
                    </div>
                    <input
                      value={searchValue}
                      onChange={(e) => setIdentifierSearch({ ...identifierSearch, [fieldKey]: e.target.value })}
                      placeholder={`Search ${humanizedFieldName}`}
                      style={{ width: '100%', padding: '8px 10px', background: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: 6, color: '#111827', marginBottom: 8 }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <input
                        type="checkbox"
                        checked={selectedValues.length === 0}
                        onChange={() => {
                          const newSelected = { ...selectedIdentifiers }
                          delete newSelected[fieldKey]
                          setSelectedIdentifiers(newSelected)
                        }}
                      />
                      <span>All {humanizedFieldName}</span>
                    </div>
                    <div style={{ maxHeight: 180, overflow: 'auto', paddingRight: 4 }}>
                      {fieldOptions.map((value) => (
                        <div key={value} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                          <input
                            type="checkbox"
                            checked={selectedValues.includes(value)}
                            onChange={() => {
                              const currentValues = selectedIdentifiers[fieldKey] || []
                              const newValues = toggleArrayValue(currentValues, value)
                              setSelectedIdentifiers({
                                ...selectedIdentifiers,
                                [fieldKey]: newValues
                              })
                            }}
                          />
                          <span>{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
              <button
                className="detail-component-data-source-select"
                onClick={() => {
                  setSelectedAnomalies([])
                  setSelectedSeverities([])
                  setSelectedSites([])
                  setSelectedIdentifiers({})
                  setIdentifierSearch({})
                }}
              >
                Reset
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="detail-component-data-source-select" onClick={() => setShowFilterModal(false)}>
                  Cancel
                </button>
                <button
                  className="detail-component-data-source-select"
                  onClick={async () => {
                    setShowFilterModal(false)
                    setPage(1)
                    // Fetch data with new filters
                    await fetchUnits()
                  }}
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


