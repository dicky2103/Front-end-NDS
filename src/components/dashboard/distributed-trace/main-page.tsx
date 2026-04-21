"use client";

import * as React from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import LinearProgress from '@mui/material/LinearProgress'

type SpanCategory = 'server' | 'client' | 'processing' | 'database' | 'otel'

interface TraceSpan {
  id: string
  label: string
  service: string
  category: SpanCategory
  startMs: number
  durationMs: number
  depth: number
}

const categoryToColor: Record<SpanCategory, string> = {
  server: '#1DB954',
  client: '#4F7BFF',
  processing: '#F0A500',
  database: '#F59E0B',
  otel: '#7C3AED',
}

const mockSpans: TraceSpan[] = [
  { id: 's1', label: '/erangel/v3-pulsa-data-confirmation', service: 'erangel-brimo-*', category: 'server', startMs: 10, durationMs: 260, depth: 0 },
  { id: 's2', label: '/erangel/v3-pulsa-data-confirmation', service: 'PHP on erangel-brimo-*', category: 'client', startMs: 35, durationMs: 230, depth: 1 },
  { id: 's3', label: 'http://vikendi-brimo-go:4010/v1/rm/select/rm_redis', service: 'main vikendi-brimo-go* on port 4010', category: 'server', startMs: 60, durationMs: 24, depth: 2 },
  { id: 's4', label: 'http://livik-brimo:4011/v1/device/select/client_id', service: 'main livik-brimo* on port 4011', category: 'server', startMs: 88, durationMs: 18, depth: 2 },
  { id: 's5', label: 'http://livik-brimo:4011/v1/device/update/sequence', service: 'main livik-brimo* on port 4011', category: 'server', startMs: 110, durationMs: 15, depth: 2 },
  { id: 's6', label: 'auth', service: 'Redis', category: 'processing', startMs: 140, durationMs: 55, depth: 2 },
  { id: 's7', label: 'exists', service: 'Redis', category: 'processing', startMs: 200, durationMs: 10, depth: 2 },
  { id: 's8', label: 'set', service: 'Redis', category: 'processing', startMs: 215, durationMs: 10, depth: 2 },
  { id: 's9', label: 'setex', service: 'Redis', category: 'processing', startMs: 232, durationMs: 9, depth: 2 },
  { id: 's10', label: 'get', service: 'Redis', category: 'processing', startMs: 246, durationMs: 8, depth: 2 },
  { id: 's11', label: 'http://livik-brimo:4011/v1/activation/select/username', service: 'main livik-brimo* on port 4011', category: 'otel', startMs: 302, durationMs: 9, depth: 2 },
]

function useTotalDuration(spans: TraceSpan[]): number {
  return React.useMemo(() => {
    const lastEnd = spans.reduce((acc, span) => Math.max(acc, span.startMs + span.durationMs), 0)
    return Math.max(350, lastEnd)
  }, [spans])
}

function Legend(): React.ReactElement {
  return (
    <Stack direction="row" gap={3} justifyContent="flex-end" sx={{ color: '#94A3B8', fontSize: 12 }}>
      <LegendItem color={categoryToColor.server} label="Server-side response time" />
      <LegendItem color={categoryToColor.client} label="Client-side response time" />
      <LegendItem color={categoryToColor.processing} label="Processing time" />
      <LegendItem color={categoryToColor.database} label="Database" />
      <LegendItem color={categoryToColor.otel} label="OpenTelemetry" />
    </Stack>
  )
}

function LegendItem({ color, label }: { color: string; label: string }): React.ReactElement {
  return (
    <Stack direction="row" gap={1} alignItems="center">
      <Box sx={{ width: 14, height: 6, borderRadius: 999, bgcolor: color }} />
      <span>{label}</span>
    </Stack>
  )
}

export default function MainPageDistributedTrace(): React.ReactElement {
  const [search, setSearch] = React.useState<string>("")
  const totalMs = useTotalDuration(mockSpans)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Title */}
      {/* <Typography variant="h5" sx={{ color: 'white', fontWeight: 800 }}>Distributed traces</Typography> */}

      {/* Top card: trace selector and quick actions */}
      <Box sx={{ bgcolor: '#0B1551', borderRadius: 2, border: '1px solid #1C2A78', p: 2 }}>
        <Stack direction="row" gap={2} alignItems="center" flexWrap="wrap">
          <Chip size="small" label="Distributed traces" sx={{ bgcolor: '#0E1A6B', color: '#9FB3FF', borderRadius: 1 }} />
          <Chip size="small" label="9db59abf07b2...5afef61" sx={{ bgcolor: '#111C73', color: '#C7D2FE', borderRadius: 1 }} />
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} mt={2} gap={2}>
          <Stack gap={0.5}>
            <Stack direction="row" gap={1} alignItems="center">
              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: categoryToColor.server }} />
              <Typography sx={{ color: 'white', fontWeight: 700 }}>
                '/erangel/v3-pulsa-data-confirmation' Trace
              </Typography>
            </Stack>
            <Typography sx={{ color: '#94A3B8', fontSize: 12 }}>Start time: 2025 August 13 10:22:03 (60010ms ago)</Typography>
          </Stack>
          <Stack direction="row" gap={1}>
            <Button size="small" variant="contained" color="primary">View logs for this trace</Button>
            <Button size="small" variant="outlined" sx={{ color: 'white', borderColor: '#2C3D99' }}>Refine analysis</Button>
            <Button size="small" variant="outlined" sx={{ minWidth: 44, color: 'white', borderColor: '#2C3D99' }}>...</Button>
          </Stack>
        </Stack>

        {/* KPIs */}
        <Stack direction={{ xs: 'column', md: 'row' }} gap={6} mt={3}>
          <KPI label="Response time" value="344ms" />
          <KPI label="Processing time" value="344ms" />
          <KPI label="Failure" value="1" />
          <KPI label="Exception" value="1" />
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ color: '#94A3B8', fontSize: 12, mb: 1 }}>Execution breakdown</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LinearProgress variant="determinate" value={95} sx={{ flex: 1, height: 8, bgcolor: '#0E1A6B', '& .MuiLinearProgress-bar': { bgcolor: '#94A3B8' } }} />
              <LinearProgress variant="determinate" value={5} sx={{ width: 80, height: 8, bgcolor: '#0E1A6B', '& .MuiLinearProgress-bar': { bgcolor: '#4F7BFF' } }} />
            </Box>
          </Box>
        </Stack>
      </Box>

      {/* Search and timeline */}
      <Box sx={{ bgcolor: '#0B1551', borderRadius: 2, border: '1px solid #1C2A78', p: 2 }}>
        <TextField
          size="small"
          placeholder="Search name, URL, SQL, attribute..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 320, mb: 2, input: { color: 'white' } }}
        />

        {/* Header scale */}
        <Box sx={{ color: '#6677C5', fontSize: 12, display: 'flex', justifyContent: 'flex-end', pr: 2 }}>
          <span>0 ms</span>
          <Box sx={{ flex: 1 }} />
          <span>50 ms</span>
          <Box sx={{ flex: 1 }} />
          <span>100 ms</span>
          <Box sx={{ flex: 1 }} />
          <span>150 ms</span>
          <Box sx={{ flex: 1 }} />
          <span>200 ms</span>
          <Box sx={{ flex: 1 }} />
          <span>250 ms</span>
          <Box sx={{ flex: 1 }} />
          <span>300 ms</span>
          <Box sx={{ flex: 1 }} />
          <span>350 ms</span>
        </Box>

        <Divider sx={{ my: 1, borderColor: '#1C2A78' }} />

        {/* Timeline rows */}
        <Stack gap={1.5}>
          {mockSpans.map((span) => (
            <TimelineRow key={span.id} span={span} totalMs={totalMs} />
          ))}
        </Stack>

        <Divider sx={{ my: 2, borderColor: '#1C2A78' }} />
        <Legend />
      </Box>
    </Box>
  )
}

function KPI({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <Stack gap={0.5} minWidth={120}>
      <Typography sx={{ color: 'white', fontSize: 22, fontWeight: 700 }}>{value}</Typography>
      <Typography sx={{ color: '#94A3B8', fontSize: 12 }}>{label}</Typography>
    </Stack>
  )
}

function TimelineRow({ span, totalMs }: { span: TraceSpan; totalMs: number }): React.ReactElement {
  const leftPercent = (span.startMs / totalMs) * 100
  const widthPercent = (span.durationMs / totalMs) * 100

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '420px 1fr', alignItems: 'center', gap: 2 }}>
      <Box>
        <Stack direction="row" gap={1} alignItems="center">
          <Box sx={{ width: 12, height: 12, borderRadius: '2px', bgcolor: '#122069', border: '1px solid #24308B' }} />
          <Stack gap={0}>
            <Typography sx={{ color: 'white', fontSize: 13 }}>{span.label}</Typography>
            <Typography sx={{ color: '#6477C4', fontSize: 11 }}>{span.service}</Typography>
          </Stack>
        </Stack>
      </Box>
      <Box sx={{ position: 'relative', height: 18, bgcolor: 'transparent' }}>
        <Box
          sx={{
            position: 'absolute',
            left: `${leftPercent}%`,
            width: `${widthPercent}%`,
            height: 8,
            borderRadius: 999,
            bgcolor: categoryToColor[span.category],
            opacity: 0.95,
            top: 5,
          }}
        />
      </Box>
    </Box>
  )
}


