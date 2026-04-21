'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, MenuItem, Select, FormControl, InputLabel } from '@mui/material';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';

import TableAuditData from './table/table-audit-data';
import { useAuditTable, AuditTableResponse } from '@/hooks/use-audit-table';
import { PaginationState } from "@tanstack/react-table";

const AuditPage = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const applicationOptions = ['QLola', 'ESB', 'BRIMO', 'NDS - New Delivery System', 'BRISPOT'];
  const [applicationFilter, setApplicationFilter] = useState(searchParams.get('application') || 'BRIMO');

  const mapApplicationToQueryName = (displayName: string): string => {
    switch (displayName) {
      case 'NDS - New Delivery System': return 'NDS';
      case 'QLola': return 'QLola';
      case 'ESB': return 'ESB';
      case 'BRIMO': return 'BRIMO';
      case 'BRISPOT': return 'BRISPOT';
      default: return displayName;
    }
  };

  useEffect(() => {
    const urlApplication = searchParams.get('application');
    if (urlApplication && urlApplication !== applicationFilter) {
      if (applicationOptions.includes(urlApplication)) {
        setApplicationFilter(urlApplication);
      } else {
        const match = applicationOptions.find(opt =>
          opt.toLowerCase().includes(urlApplication.toLowerCase()) ||
          urlApplication.toLowerCase().includes(opt.toLowerCase())
        );
        setApplicationFilter(match || urlApplication);
      }
    }
  }, [searchParams, applicationOptions, applicationFilter]);

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [currentSort, setCurrentSort] = useState<string | null>(null);
  const [desc, setDesc] = useState(false);
  const [forceRefresh, setForceRefresh] = useState(0);

  // Filters
  const [auditStatusFilter, setAuditStatusFilter] = useState<string>('All'); // All | Audit | Not Audit
  const [auditDetailStatusFilter, setAuditDetailStatusFilter] = useState<string>('All'); // detail label

  // Build detail options based on auditStatusFilter
  const detailOptions = useMemo(() => {
    if (auditStatusFilter === 'Audit') {
      return ['All', 'Comply', 'Not Comply'] as const;
    }
    if (auditStatusFilter === 'Not Audit') {
      return [
        'All',
        'Audit Failed',
        'Not Supported',
        'Not Yet Audited',
        'Unknown Status',
        'Unreachable Host',
      ] as const;
    }
    return [
      'All',
      'Audit Failed',
      'Comply',
      'Not Comply',
      'Not Supported',
      'Not Yet Audited',
      'Unknown Status',
      'Unreachable Host'
    ] as const;
  }, [auditStatusFilter]);

  // Guard: if current detail value not in current options, reset to 'All'
  useEffect(() => {
    if (!detailOptions.includes(auditDetailStatusFilter as any)) {
      setAuditDetailStatusFilter('All');
    }
  }, [detailOptions, auditDetailStatusFilter]);

  const getFilteredData = (data: any[]) => {
    if (!data) return [];
    let filtered = data;

    // Primary filter by Audit/Not Audit
    switch (auditStatusFilter) {
      case 'Audit':
        filtered = filtered.filter(row => ['Comply', 'Not Comply'].includes(row.audit_status));
        break;
      case 'Not Audit':
        filtered = filtered.filter(row => !['Comply', 'Not Comply'].includes(row.audit_status));
        break;
      case 'All':
      default:
        break;
    }

    // Secondary filter by detail status
    if (auditDetailStatusFilter !== 'All') {
      const v = auditDetailStatusFilter;
      filtered = filtered.filter(row => row.status === v);
    }
    return filtered;
  };

  const mappedApplication = mapApplicationToQueryName(applicationFilter);
  const { data: auditData, loading: isLoading } = useAuditTable({
    enabled: !!applicationFilter,
    application: mappedApplication,
  });

  useEffect(() => { setForceRefresh(prev => prev + 1); }, [mappedApplication]);

  const handleChangePage = (page: number) => setPagination(prev => ({ ...prev, pageIndex: page - 1 }));
  const handlePageSizeChange = (size: number) => setPagination(prev => ({ ...prev, pageSize: size, pageIndex: 0 }));
  const handleSortChange = (columnKey: string | null) => {
    if (columnKey === currentSort) setDesc(prev => !prev);
    else { setCurrentSort(columnKey); setDesc(false); }
  };

  const columns: ColumnDef<AuditTableResponse>[] = [
    { accessorKey: 'timestamp', header: 'Date', enableSorting: true },
    { accessorKey: 'application', header: 'Application', enableSorting: true },
    { accessorKey: 'ip_address', header: 'IP Address', enableSorting: true },
    { accessorKey: 'status', header: 'Status', enableSorting: true },
    { accessorKey: 'os_type_and_version', header: 'OS Type & Version', enableSorting: true },
    { accessorKey: 'rule_passed', header: 'Rule Passed', enableSorting: true },
    { accessorKey: 'rule_failed', header: 'Rule Failed', enableSorting: true },
    { accessorKey: 'score', header: 'Score', enableSorting: true },
    { accessorKey: 'audit_status', header: 'Audit Status', enableSorting: true },
    { accessorKey: 'audit_time', header: 'Audit Time', enableSorting: true },
  ];

  return (
    <Box className="p-6" sx={{ position: 'relative' }}>
      {/* Summary Cards */}
      <Box className="mb-6">
        <Typography variant="h5" component="h2" className="text-white font-semibold" sx={{ mb: '20px' }}>
          Summary Audit Server - {applicationFilter}
        </Typography>
        <Box className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Box className="bg-[#181F3A] p-3 rounded-lg border border-[#4A90E2] text-center">
            <Typography variant="body2" className="text-gray-400 mb-2">Total Server ({applicationFilter})</Typography>
            <Typography variant="h5" className="text-white font-bold">{auditData ? auditData.length : 0}</Typography>
          </Box>
          <Box className="bg-[#181F3A] p-3 rounded-lg border border-[#4A90E2] text-center">
            <Typography variant="body2" className="text-gray-400 mb-2">Audited Server ({applicationFilter})</Typography>
            <Typography variant="h5" className="text-white font-bold">
              {auditData ? auditData.filter(row => ['Comply', 'Not Comply'].includes(row.audit_status)).length : 0}
            </Typography>
          </Box>
          <Box className="bg-[#181F3A] p-3 rounded-lg border border-[#4A90E2] text-center">
            <Typography variant="body2" className="text-gray-400 mb-2">Compliance Score ({applicationFilter})</Typography>
            <Typography variant="h5" className="text-white font-bold">
              {auditData && auditData.length > 0
                ? (() => {
                    const audited = auditData.filter(r => ['Comply', 'Not Comply'].includes(r.audit_status));
                    return audited.length > 0
                      ? (audited.reduce((s, r) => s + (r.score || 0), 0) / audited.length).toFixed(2)
                      : '0.00';
                  })()
                : '0.00'}
            </Typography>
          </Box>
        </Box>
      </Box>

      <Box className="flex justify-between items-center mb-6" sx={{ position: 'relative', zIndex: 1000 }}>
        <Typography variant="h6" component="h1" className="text-white font-bold">
          Detail Audit Server {applicationFilter ? `(${applicationFilter})` : ''}
        </Typography>

        <Box className="flex items-center gap-4">
          {/* Application */}
          <FormControl variant="outlined" size="small" sx={{ minWidth: 200, position: 'relative', zIndex: 1000 }}>
            <InputLabel id="application-select-label" sx={{ color: 'white !important', backgroundColor: '#060f2c', px: 0.5 }}>
              Application
            </InputLabel>
            <Select
              key={applicationFilter}
              labelId="application-select-label"
              id="application-select"
              value={applicationFilter}
              label="Application"
              onChange={(e) => {
                const newValue = e.target.value as string;
                setApplicationFilter(newValue);
                setPagination(prev => ({ ...prev, pageIndex: 0 }));
                setTimeout(() => {
                  const params = new URLSearchParams(searchParams.toString());
                  params.set('application', newValue);
                  router.replace(`${pathname}?${params.toString()}`);
                }, 0);
              }}
              sx={{
                color: 'white',
                backgroundColor: '#181F3A',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '& .MuiSvgIcon-root': { color: '#4A90E2' },
                '& .MuiSelect-select': { color: 'white' },
              }}
              MenuProps={{
                PaperProps: {
                  sx: {
                    backgroundColor: '#181F3A',
                    color: 'white',
                    '& .MuiMenuItem-root': {
                      color: 'white',
                      '&:hover': { backgroundColor: '#4A90E2' },
                      '&.Mui-selected': { backgroundColor: '#0f1a3a', color: '#4A90E2', fontWeight: 600 },
                      '&.Mui-selected:hover': { backgroundColor: '#0f1a3a' },
                    },
                  },
                },
              }}
            >
              {applicationOptions.map((option) => (
                <MenuItem key={option} value={option} selected={option === applicationFilter}>
                  {option}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Audit Status */}
          <FormControl variant="outlined" size="small" sx={{ minWidth: 150, position: 'relative', zIndex: 1000 }}>
            <InputLabel id="audit-status-select-label" sx={{ color: 'white !important', backgroundColor: '#060f2c', px: 0.5 }}>
              Status
            </InputLabel>
            <Select
              labelId="audit-status-select-label"
              id="audit-status-select"
              value={auditStatusFilter}
              label="Status"
              onChange={(e) => {
                const newValue = e.target.value as string;
                setAuditStatusFilter(newValue);
                // reset detail ke 'All' saat pindah kategori besar
                setAuditDetailStatusFilter('All');
                setPagination(prev => ({ ...prev, pageIndex: 0 }));
              }}
              sx={{
                color: 'white',
                backgroundColor: '#181F3A',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '& .MuiSvgIcon-root': { color: '#4A90E2' },
                '& .MuiSelect-select': { color: 'white' },
              }}
              MenuProps={{
                PaperProps: {
                  sx: {
                    backgroundColor: '#181F3A',
                    color: 'white',
                    '& .MuiMenuItem-root': {
                      color: 'white',
                      '&:hover': { backgroundColor: '#4A90E2' },
                      '&.Mui-selected': { backgroundColor: '#0f1a3a', color: '#4A90E2', fontWeight: 600 },
                      '&.Mui-selected:hover': { backgroundColor: '#0f1a3a' },
                    },
                  },
                },
              }}
            >
              <MenuItem value="All">All</MenuItem>
              <MenuItem value="Audit">Audit</MenuItem>
              <MenuItem value="Not Audit">Not Audit</MenuItem>
            </Select>
          </FormControl>

          {/* Audit Detail Status */}
          <FormControl variant="outlined" size="small" sx={{ minWidth: 180, zIndex: 1 }}>
            <InputLabel id="audit-detail-status-select-label" sx={{ color: 'white !important', backgroundColor: '#060f2c', px: 0.5 }}>
              Audit Detail Status
            </InputLabel>

            <Select
              labelId="audit-detail-status-select-label"
              id="audit-detail-status-select"
              value={auditDetailStatusFilter}
              label="Audit Detail Status"
              onChange={(e) => {
                const v = e.target.value as string;
                setAuditDetailStatusFilter(v);
                setPagination(p => ({ ...p, pageIndex: 0 }));
              }}
              renderValue={(v) => (v ? String(v) : 'All')}
              sx={{
                color: 'white',
                backgroundColor: '#181F3A',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#4A90E2' },
                '& .MuiSvgIcon-root': { color: '#4A90E2' },
                '& .MuiSelect-select': { color: 'white' },
              }}
              MenuProps={{
                disablePortal: false,
                disableScrollLock: true,
                keepMounted: true,
                slotProps: { root: { sx: { zIndex: 2000 } } },
                PaperProps: {
                  sx: {
                    backgroundColor: '#181F3A',
                    color: 'white',
                    zIndex: 2001,
                    '& .MuiMenuItem-root': {
                      color: 'white',
                      '&:hover': { backgroundColor: '#4A90E2' },
                      '&.Mui-selected': { backgroundColor: '#0f1a3a', color: '#4A90E2', fontWeight: 600 },
                      '&.Mui-selected:hover': { backgroundColor: '#0f1a3a' },
                    },
                  },
                },
              }}
            >
              {detailOptions.map(opt => (
                <MenuItem key={opt} value={opt}>{opt}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Box>

      <Box className="bg-[#060f2c] p-4 rounded-lg">
        {!isLoading && (!auditData || auditData.length === 0) ? (
          <Box className="flex flex-col items-center justify-center py-12">
            <Typography variant="h6" className="text-gray-400 mb-2">
              No audit data found for {applicationFilter}
            </Typography>
            <Typography variant="body2" className="text-gray-500">
              Try selecting a different application or check back later
            </Typography>
          </Box>
        ) : (
          <TableAuditData
            data={getFilteredData(auditData) || []}
            totalRows={getFilteredData(auditData)?.length || 0}
            columns={columns}
            pagination={pagination}
            handleChangePage={handleChangePage}
            handlePageSizeChange={handlePageSizeChange}
            isLoadingHeader={isLoading}
            isLoading={isLoading}
            currentSort={currentSort}
            desc={desc}
            handleSortChange={handleSortChange}
          />
        )}
      </Box>
    </Box>
  );
};

export default AuditPage;
