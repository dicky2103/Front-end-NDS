'use client'

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import {
  ReactFlow,
  Node,
  Edge,
  NodeTypes,
  EdgeTypes,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  NodeMouseHandler,
  EdgeMouseHandler,
  Connection,
  addEdge,
  Handle,
  Position,
  ReactFlowProvider,
  useNodesState,
  useEdgesState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './reactflow-network.css'
import ProblemBreakdownPanel from './ProblemBreakdownPanel'
import LinePanel from './line-detail'
import NodePanel from './node-detail'
import { config } from '@/config'
import { fetchQcashFlowTree, fetchQcashFlowTreeDetail, pickSeverity, fetchLatestAlertsQcash, convertSeverityToNumber, handleStartEnd } from '@/helper'
import DropdownTime from '../overview/button/dropdown-time'

// import { motion } from 'framer-motion' // Removed for now

// Custom Network Device Node Component
interface NetworkDeviceNodeProps {
  data: {
    label: string
    icon: string
    severity: number
    nodeId: string
    children?: Array<{ id: string; label: string; ip: string }>
    isConnectable?: boolean
  }
}

// Custom Box Node Component
interface BoxNodeProps {
  data: {
    label: string
    severity: number
    nodeId: string
  }
}

// Small rectangular node placed at the left of DC LTM
interface RectNodeProps {
  data: {
    title: string
    subtitle?: string
    nodeId: string
    severity?: number
  }
}

// Small chip node to represent VS/Pool labels
interface ChipNodeProps {
  data: {
    label: string
    nodeId: string
    severity?: number
  }
}

const timerange = 3;

// Default time ranges for dropdown
const defaultTimeRanges: Record<string, number> = {
  'Last 3 minutes': 3,
  'Last 5 minutes': 5,
  'Last 10 minutes': 10,
  'Last 15 minutes': 15,
  'Last 30 minutes': 30,
  'Last 1 hours': 60,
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

// Provider metadata for styling
const PROVIDER_META: Record<string, { color: string }> = {
  'TELKOM': { color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  'INDOSAT': { color: 'bg-red-500/20 text-red-300 border-red-500/30' },
  'XL': { color: 'bg-green-500/20 text-green-300 border-green-500/30' },
  'LINKNET': { color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  'Default': { color: 'bg-slate-500/20 text-slate-300 border-slate-500/30' }
};



// Loading overlay component for flow tree # side panel
function FlowTreeLoadingOverlay({ isLoading }: { isLoading: boolean }) {
  if (!isLoading) return null;
  
  return (
    <div className="absolute top-4 right-4 z-50">
      <div className="bg-slate-800/90 rounded-lg px-4 py-2 border border-slate-600 shadow-lg">
        <div className="flex items-center space-x-2">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
          </div>
          <span className="text-white text-sm font-medium">Loading...</span>
        </div>
      </div>
    </div>
  );
}


const BoxNode = ({ data }: BoxNodeProps) => {
  const severityColors = {
    0: '#22c55e', // Green
    1: '#22c55e', // Green 
    2: '#f59e0b', // Orange
    3: '#ef4444'  // Red
  }

  const boxStyle = {
    border: `2px solid ${severityColors[data.severity as keyof typeof severityColors] || '#22c55e'}`
  }

  return (
    <div className="box-node" style={boxStyle} data-severity={data.severity}>
      <Handle
        type="target"
        id="top"
        position={Position.Top}
        isConnectable={false}
        style={{ 
          visibility: 'hidden',
          background: '#4b5a7c',
          border: '2px solid #06d6a0', 
          width: '12px',
          height: '12px'
        }}
      />
      
    </div>
  )
}

// Rectangular node used for hosts on the left of DC LTM
const RectNode = ({ data }: RectNodeProps) => {
  const severityColors = {
    0: '#22c55e',
    1: '#22c55e',
    2: '#f59e0b',
    3: '#ef4444'
  } as const;
  const borderColor = severityColors[(data.severity ?? 0) as 0|1|2|3] ?? '#22c55e';
  return (
    <div className="rect-node" data-severity={data.severity ?? 0} style={{ border: `2px solid ${borderColor}`, boxShadow: `0 0 0 2px ${borderColor}33` }}>
      <Handle type="target" id="top" position={Position.Top} isConnectable={false} style={{ visibility: 'hidden' }} />
      <Handle type="source" id="top_out" position={Position.Top} isConnectable={false} style={{ visibility: 'hidden' }} />
      <Handle type="target" id="left" position={Position.Left} isConnectable={false} style={{ visibility: 'hidden' }} />
      <Handle type="target" id="bottom_in" position={Position.Bottom} isConnectable={false} style={{ visibility: 'hidden' }} />
      <div className="rect-node__content">
        <div className="rect-node__title">{data.title}</div>
        {data.subtitle ? <div className="rect-node__subtitle">{data.subtitle}</div> : null}
      </div>
      <Handle type="source" id="bottom" position={Position.Bottom} isConnectable={false} style={{ visibility: 'hidden' }} />
      <Handle type="source" id="right" position={Position.Right} isConnectable={false} style={{ visibility: 'hidden' }} />
      <Handle type="source" id="left" position={Position.Left} isConnectable={false} style={{ visibility: 'hidden' }} />
    </div>
  )
}

// Small chip-like node for VS/Pool labels
const ChipNode = ({ data }: ChipNodeProps) => {
  const sev = data.severity ?? 0;
  const severityColors = {
    0: '#22c55e', // Green
    1: '#22c55e', // Green
    2: '#f59e0b', // Orange
    3: '#ef4444'  // Red
  } as const;
  const borderColor = severityColors[(sev as 0|1|2|3)] ?? '#22c55e';

  return (
    <div
      className="chip-node"
      data-severity={sev}
      style={{ border: `2px solid ${borderColor}`, boxShadow: `0 0 0 2px ${borderColor}33` }}
    >
      <Handle type="target" id="top" position={Position.Top} isConnectable={false} style={{ visibility: 'hidden' }} />
      <Handle type="target" id="left" position={Position.Left} isConnectable={false} style={{ visibility: 'hidden' }} />
      <Handle type="target" id="right" position={Position.Right} isConnectable={false} style={{ visibility: 'hidden' }} />
      <span className="chip-node__label">{data.label}</span>
      <Handle type="source" id="bottom" position={Position.Bottom} isConnectable={false} style={{ visibility: 'hidden' }} />
      <Handle type="source" id="right" position={Position.Right} isConnectable={false} style={{ visibility: 'hidden' }} />
    </div>
  )
}

const NetworkDeviceNode = ({ data }: NetworkDeviceNodeProps) => {
  const severityColors = {
    0: '#22c55e', // Green
    1: '#22c55e', // Green 
    2: '#f59e0b', // Orange
    3: '#ef4444'  // Red
  }

  const iconStyle = data.severity >= 0 ? {
    borderColor: severityColors[data.severity as keyof typeof severityColors] || '#22c55e',
    boxShadow: `0 0 0 2px ${severityColors[data.severity as keyof typeof severityColors] || '#22c55e'}`
  } : {}

  return (
    <div className="network-device-node">
      {/* Multiple handles for all sides */}
      
      {/* Top handle */}
      <Handle
        type="target"
        id="top"
        position={Position.Top}
        isConnectable={false}
        style={{ 
          visibility: 'hidden',
          background: '#4b5a7c',
          border: '2px solid #06d6a0', 
          width: '12px',
          height: '12px'
        }}
      />
      
      {/* Bottom handle */}
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        isConnectable={false}
        style={{ 
          visibility: 'hidden',
          background: '#4b5a7c',
          border: '2px solid #06d6a0',
          width: '12px', 
          height: '12px'
        }}
      />
      {/* Bottom inbound handle */}
      <Handle
        type="target"
        id="bottom_in"
        position={Position.Bottom}
        isConnectable={false}
        style={{ 
          visibility: 'hidden',
          background: '#4b5a7c',
          border: '2px solid #06d6a0',
          width: '12px', 
          height: '12px'
        }}
      />

      {/* Left handle */}
      <Handle
        type="target"
        id="left"
        position={Position.Left}
        isConnectable={false}
        style={{ 
          visibility: 'hidden',
          background: '#4b5a7c',
          border: '2px solid #118ab2',
          width: '12px',
          height: '12px'
        }}
      />
      
      {/* Left source handle */}
      <Handle
        type="source"
        id="left"
        position={Position.Left}
        isConnectable={false}
        style={{ 
          visibility: 'hidden',
          background: '#4b5a7c',
          border: '2px solid #118ab2',
          width: '12px',
          height: '12px'
        }}
      />

      {/* Right handle */}
      <Handle
        type="source"
        id="right"
        position={Position.Right}
        isConnectable={false}
        style={{ 
          visibility: 'hidden',
          background: '#4b5a7c',
          border: '2px solid #118ab2',
          width: '12px',
          height: '12px'
        }}
      />
      {/* Right inbound handle for targeting edges to the right side */}
      <Handle
        type="target"
        id="right_in"
        position={Position.Right}
        isConnectable={false}
        style={{ 
          visibility: 'hidden',
          background: '#4b5a7c',
          border: '2px solid #118ab2',
          width: '12px',
          height: '12px'
        }}
      />

      <div className="network-node__icon" style={iconStyle}>
        <img src={data.icon} alt={data.label} />
      </div>
      <div className="network-node__label">
        {data.label.split('\n').map((line, i) => (
          <span key={i} className="network-node__label-line">{line}</span>
        ))}
      </div>
    </div>
  )
}

// Configure custom node types
const nodeTypes: NodeTypes = {
  networkDevice: NetworkDeviceNode,
  boxNode: BoxNode,
  rectNode: RectNode,
  chipNode: ChipNode,
}

  // Helper function to get line color based on severity
  const getLineColor = (severity: number) => {
    const colors = {
      0: '#22c55e', // Green (normal)
      1: '#22c55e', // Green (info)
      2: '#f59e0b', // Orange (warning)
      3: '#ef4444',  // Red (critical)
      4: '#c5c5c5', 
    }
    return colors[severity as keyof typeof colors] || '#22c55e'
  }

export default function ReactFlowNetworkTopology() {
  const canvasRef = useRef<HTMLDivElement>(null)
  
  // Time filter state
  const [selectedRange, setSelectedRange] = useState<string>(() => {
    // Try to get from localStorage first, fallback to default
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('qcash-flow-selected-range');
      return saved || 'Last 3 minutes';
    }
    return 'Last 3 minutes';
  })
  const [lastTimeRange, setLastTimeRange] = useState(handleStartEnd(selectedRange))
  const [refreshInterval, setRefreshInterval] = useState<number | null>(30000)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [showAutoRefreshDropdown, setShowAutoRefreshDropdown] = useState<boolean>(false)
  
  // State management - Three nodes from the diagram
  const [severity, setSeverity] = useState<Record<string, number>>({
    'bricams_domain': 0,
    'cwaf': 0,
    'domain_cwaf_connection': 0,//side
    'internet_module_rgn': 0,
    'cwaf_internet_connection': 0,//bottom
    'gtm': 0,
    'internet_gtm_connection': 0,//side
    'ltm': 0,
    'gtm_ltm_connection': 0,//side
    'dmz_fw': 0,
    'ltm_dmz_fw_connection': 0,//bottom
    'core_switch': 0,
    'dmz_fw_core_switch_connection': 0,//side
    'distribution_switch': 0,
    'core_switch_distribution_switch_connection': 0,//bottom
    'dc_ltm': 0,
    'dc_ltm_distribution_switch_connection': 0,//side
    'co_fw': 0,
    'distribution_switch_co_fw_connection': 0,//bottom
    'access_switch': 0,
    'co_fw_access_switch_connection': 0,//side
    'border_switch': 0,
    'access_switch_border_switch_connection': 0,//bottom
    'spine_switch': 0,
    'border_switch_spine_connection': 0,//bottom
    'leaf_switch': 0,
    'spine_switch_leaf_connection': 0,//bottom
    'tor_switch': 0,
     'access_switch_tor_connection': 0,//bottom
     'border_switch2': 0,
     'fw_gajah_mada': 0,
     'border_switch3': 0,
     'spine_switch2': 0,
     'leaf_switch2': 0,
     'core_switch_backbone': 0,//vertical backbone
     'horizontal_bus_distribution_border2': 0,//horizontal bus
     'border_switch2_fw_gajah_mada_connection': 0,//horizontal connection
     'fw_gajah_mada_border_switch3_connection': 0,//horizontal connection
     'border_switch2_spine_switch2_connection': 0,//vertical spine-leaf
     'spine_switch2_leaf_switch2_connection': 0,//vertical spine-leaf
     'spine_switch3': 0,
     'service_switch': 0,
     'ns_fw': 0,
     'leaf_switch3': 0,
     'border_switch3_spine_switch3_connection': 0,//vertical
     'spine_switch3_service_switch_connection': 0,//horizontal
     'spine_switch3_leaf_switch3_connection': 0,//vertical
     'service_switch_ns_fw_connection': 0,//vertical
     'bus_drop_distribution_switch': 0,//vertical drop
     'bus_drop_border_switch2': 0,//vertical drop
     'bus_drop_border_switch3': 0,//vertical drop
     // Combined box severity
     'combined_switch_box': 0,
     // Combined box connections severity
     'tor_switch_combined_box_connection': 0,
     'leaf_switch_combined_box_connection': 0,
     'leaf_switch2_combined_box_connection': 0,
     'leaf_switch3_combined_box_connection': 0,
     // Switch hub severity
     'switch_hub': 0,
     'switch_hub_to_ocp_connection': 0,
     // Architecture nodes severity (based on diagram)
     'ocp': 0,
     'rabbitmq': 0,
     'nexus': 0,
     'minio': 0,
     'pdb': 0,
     'pg_bouncer_pdb': 0,
     'mongodb': 0,
     'edb': 0,
     'pg_pool': 0,
     'pg_bouncer_edb': 0,
     'redis': 0,
     'logging': 0,
     'surrounding': 0,
     'surrounding2': 0,
     // New DNS nodes (left-of DC LTM)
     'svc_minior': 0,
     'svc_pyroar': 0,
     'svc_monferno': 0,
     'svc_qcash_edb': 0,
     'svc_regice': 0,
     // Architecture connections severity
     'ocp_minio_connection': 0,
     'ocp_rabbitmq_connection': 4,
     'ocp_nexus_connection': 4,
     'ocp_pdb_connection': 0,
     'ocp_mongodb_connection': 0,
     'ocp_edb_connection': 0,
     'ocp_redis_connection': 0,
     'ocp_logging_connection': 0,
     'ocp_surrounding_connection': 0,
     'ocp_surrounding2_connection': 0
     ,
     // New OCP connections to pg components
     'ocp_pg_pool_connection': 0,
     'ocp_pg_bouncer_connection': 0,
     'ocp_pg_bouncer_pdb_connection': 0,
     'pg_pool_to_edb_connection': 0,
     'pg_bouncer_edb_to_edb_connection': 0,
     'pg_bouncer_pdb_to_pdb_connection': 0,

     // Connection DNS to Apps
     'svc_minior_to_minio': 0,
     'svc_pyroar_to_pdb': 0,
     'svc_monferno_to_mongodb': 0,
     'svc_qcash_edb_to_edb': 0,
     'svc_regice_to_redis': 0,

     // Connection DC LTM to DNS
     'dc_ltm_to_svc_minior': 4,
     'dc_ltm_to_svc_pyroar': 4,
     'dc_ltm_to_svc_monferno': 4,
     'dc_ltm_to_svc_qcash_edb': 4,
     'dc_ltm_to_svc_regice': 4,
   })

  // Latest alerts state
  const [latestAlerts, setLatestAlerts] = useState<any[]>([])
  const [loadingAlerts, setLoadingAlerts] = useState<boolean>(false)
  
  // Flow tree state
  const [loadingFlow, setLoadingFlow] = useState<boolean>(false)
  const [flowError, setFlowError] = useState<string | null>(null)

  // Expandable node state
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [expandPos, setExpandPos] = useState<{ top: number; left: number } | null>(null)
  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  
  // Separator line Y position (between CWAF and Internet Module RGN)
  const [separatorY, setSeparatorY] = useState<number | null>(null)
  
  // Vertical separator X positions (between MongoDB–EDB and Redis–Logging)
  const [separatorXMongoEdb, setSeparatorXMongoEdb] = useState<number | null>(null)
  const [separatorXRedisLogging, setSeparatorXRedisLogging] = useState<number | null>(null)
  
  // Internet Module RGN detail data state
  const [internetItems, setInternetItems] = useState<Array<{ node_name: string; interface_name?: string; severity?: number; type?: string }>>([])
  const [internetLoading, setInternetLoading] = useState<boolean>(false)
  const [internetError, setInternetError] = useState<string | null>(null)
  
  // OCP detail data state
  const [ocpItems, setOcpItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number; list_metric?: string[]; list_value?: number[] }>>([])
  const [ocpLoading, setOcpLoading] = useState<boolean>(false)
  const [ocpError, setOcpError] = useState<string | null>(null)
  
  // CWAF detail data state
  const [cwafItems, setCwafItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; severity?: number }>>([])
  const [cwafLoading, setCwafLoading] = useState<boolean>(false)
  const [cwafError, setCwafError] = useState<string | null>(null)
  
  // LTM detail data state
  const [ltmItems, setLtmItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [ltmLoading, setLtmLoading] = useState<boolean>(false)
  const [ltmError, setLtmError] = useState<string | null>(null)
  
  // Redis detail data state
  const [redisItems, setRedisItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [redisLoading, setRedisLoading] = useState<boolean>(false)
  const [redisError, setRedisError] = useState<string | null>(null)
  
  // MongoDB detail data state
  const [mongoItems, setMongoItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [mongoLoading, setMongoLoading] = useState<boolean>(false)
  const [mongoError, setMongoError] = useState<string | null>(null)
  
  // Minio detail data state
  const [minioItems, setMinioItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [minioLoading, setMinioLoading] = useState<boolean>(false)
  const [minioError, setMinioError] = useState<string | null>(null)
  
  // EDB detail data state
  const [edbItems, setEdbItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [edbLoading, setEdbLoading] = useState<boolean>(false)
  const [edbError, setEdbError] = useState<string | null>(null)
  
  // PDB detail data state
  const [pdbItems, setPdbItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [pdbLoading, setPdbLoading] = useState<boolean>(false)
  const [pdbError, setPdbError] = useState<string | null>(null)
  
  // Logging detail data state
  const [loggingItems, setLoggingItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [loggingLoading, setLoggingLoading] = useState<boolean>(false)
  const [loggingError, setLoggingError] = useState<string | null>(null)

  // Surrounding2 detail data state
  const [surrounding2Items, setSurrounding2Items] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [surrounding2Loading, setSurrounding2Loading] = useState<boolean>(false)
  const [surrounding2Error, setSurrounding2Error] = useState<string | null>(null)

  // Surrounding (left) detail data state
  const [surroundingItems, setSurroundingItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [surroundingLoading, setSurroundingLoading] = useState<boolean>(false)
  const [surroundingError, setSurroundingError] = useState<string | null>(null)

  // Core Switch detail data state
  const [coreItems, setCoreItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [coreLoading, setCoreLoading] = useState<boolean>(false)
  const [coreError, setCoreError] = useState<string | null>(null)

  // DMZ FW detail data state
  const [dmzItems, setDmzItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [dmzLoading, setDmzLoading] = useState<boolean>(false)
  const [dmzError, setDmzError] = useState<string | null>(null)

  // CO FW detail data state
  const [cofwItems, setCofwItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [cofwLoading, setCofwLoading] = useState<boolean>(false)
  const [cofwError, setCofwError] = useState<string | null>(null)

  // Access Switch detail data state
  const [accessItems, setAccessItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [accessLoading, setAccessLoading] = useState<boolean>(false)
  const [accessError, setAccessError] = useState<string | null>(null)

  // ToR Switch detail data state
  const [torItems, setTorItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [torLoading, setTorLoading] = useState<boolean>(false)
  const [torError, setTorError] = useState<string | null>(null)

  // FW Gajah Mada detail data state
  const [gajahItems, setGajahItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [gajahLoading, setGajahLoading] = useState<boolean>(false)
  const [gajahError, setGajahError] = useState<string | null>(null)

  // Service Switch detail data state
  const [svcSwitchItems, setSvcSwitchItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [svcSwitchLoading, setSvcSwitchLoading] = useState<boolean>(false)
  const [svcSwitchError, setSvcSwitchError] = useState<string | null>(null)

  // NS FW (Non SSLO) detail data state
  const [nsfwItems, setNsfwItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [nsfwLoading, setNsfwLoading] = useState<boolean>(false)
  const [nsfwError, setNsfwError] = useState<string | null>(null)

  // Border Switch detail data state (shared for border_switch, border_switch2, border_switch3)
  const [borderItems, setBorderItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [borderLoading, setBorderLoading] = useState<boolean>(false)
  const [borderError, setBorderError] = useState<string | null>(null)

  // Distribution Switch detail data state
  const [distItems, setDistItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [distLoading, setDistLoading] = useState<boolean>(false)
  const [distError, setDistError] = useState<string | null>(null)

  // Spine Switch detail data state
  const [spineItems, setSpineItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [spineLoading, setSpineLoading] = useState<boolean>(false)
  const [spineError, setSpineError] = useState<string | null>(null)

  // PG components detail data state
  const [pgPoolItems, setPgPoolItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [pgPoolLoading, setPgPoolLoading] = useState<boolean>(false)
  const [pgPoolError, setPgPoolError] = useState<string | null>(null)

  const [pgBouncerEdbItems, setPgBouncerEdbItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [pgBouncerEdbLoading, setPgBouncerEdbLoading] = useState<boolean>(false)
  const [pgBouncerEdbError, setPgBouncerEdbError] = useState<string | null>(null)

  const [pgBouncerPdbItems, setPgBouncerPdbItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [pgBouncerPdbLoading, setPgBouncerPdbLoading] = useState<boolean>(false)
  const [pgBouncerPdbError, setPgBouncerPdbError] = useState<string | null>(null)

  // GTM detail data state
  const [gtmItems, setGtmItems] = useState<Array<{ node_name: string; interface_name?: string; severity?: number }>>([])
  const [gtmLoading, setGtmLoading] = useState<boolean>(false)
  const [gtmError, setGtmError] = useState<string | null>(null)

  // Internet ↔ GTM line detail data state
  const [internetGtmItems, setInternetGtmItems] = useState<Array<{ node_name: string; interface_name?: string; severity?: number }>>([])
  const [internetGtmLoading, setInternetGtmLoading] = useState<boolean>(false)
  const [internetGtmError, setInternetGtmError] = useState<string | null>(null)
  // LTM ↔ DMZ FW line detail data state
  const [ltmDmzItems, setLtmDmzItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [ltmDmzLoading, setLtmDmzLoading] = useState<boolean>(false)
  const [ltmDmzError, setLtmDmzError] = useState<string | null>(null)
  // DMZ FW ↔ Core Switch line detail data state
  const [dmzCoreItems, setDmzCoreItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; type?: string; severity?: number }>>([])
  const [dmzCoreLoading, setDmzCoreLoading] = useState<boolean>(false)
  const [dmzCoreError, setDmzCoreError] = useState<string | null>(null)
  // DC LTM ↔ Distribution Switch line detail data state
  const [dcLtmDistItems, setDcLtmDistItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; type?: string; severity?: number }>>([])
  const [dcLtmDistLoading, setDcLtmDistLoading] = useState<boolean>(false)
  const [dcLtmDistError, setDcLtmDistError] = useState<string | null>(null)
  // Core Switch ↔ Distribution Switch line detail data state
  const [coreDistItems, setCoreDistItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; type?: string; severity?: number }>>([])
  const [coreDistLoading, setCoreDistLoading] = useState<boolean>(false)
  const [coreDistError, setCoreDistError] = useState<string | null>(null)
  // Distribution Switch ↔ Core Firewall line detail data state
  const [distCofwItems, setDistCofwItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; type?: string; severity?: number }>>([])
  const [distCofwLoading, setDistCofwLoading] = useState<boolean>(false)
  const [distCofwError, setDistCofwError] = useState<string | null>(null)
  // Core Firewall ↔ Access Switch line detail data state
  const [cofwAccessItems, setCofwAccessItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; type?: string; severity?: number }>>([])
  const [cofwAccessLoading, setCofwAccessLoading] = useState<boolean>(false)
  const [cofwAccessError, setCofwAccessError] = useState<string | null>(null)
  // Access Switch ↔ TOR Switch line detail data state
  const [accessTorItems, setAccessTorItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; type?: string; severity?: number }>>([])
  const [accessTorLoading, setAccessTorLoading] = useState<boolean>(false)
  const [accessTorError, setAccessTorError] = useState<string | null>(null)
  // Access Switch ↔ Border Switch line detail data state
  const [accessBorderItems, setAccessBorderItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [accessBorderLoading, setAccessBorderLoading] = useState<boolean>(false)
  const [accessBorderError, setAccessBorderError] = useState<string | null>(null)
  // Border Switch ↔ Spine Switch line detail data state
  const [borderSpineItems, setBorderSpineItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [borderSpineLoading, setBorderSpineLoading] = useState<boolean>(false)
  const [borderSpineError, setBorderSpineError] = useState<string | null>(null)
  // Core Switch ↔ Border Switch line detail data state
  const [coreBorderItems, setCoreBorderItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [coreBorderLoading, setCoreBorderLoading] = useState<boolean>(false)
  const [coreBorderError, setCoreBorderError] = useState<string | null>(null)
  // TOR Switch ↔ Apps line detail data state
  const [torAppsItems, setTorAppsItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [torAppsLoading, setTorAppsLoading] = useState<boolean>(false)
  const [torAppsError, setTorAppsError] = useState<string | null>(null)
  // Border Switch ↔ FW Gajah Mada line detail data state
  const [borderFwItems, setBorderFwItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [borderFwLoading, setBorderFwLoading] = useState<boolean>(false)
  const [borderFwError, setBorderFwError] = useState<string | null>(null)
  // Border Switch2 ↔ Spine Switch2 line detail data state
  const [borderSpine2Items, setBorderSpine2Items] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [borderSpine2Loading, setBorderSpine2Loading] = useState<boolean>(false)
  const [borderSpine2Error, setBorderSpine2Error] = useState<string | null>(null)
  // FW Gajah Mada ↔ Border Switch3 line detail data state
  const [fwBorder3Items, setFwBorder3Items] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [fwBorder3Loading, setFwBorder3Loading] = useState<boolean>(false)
  const [fwBorder3Error, setFwBorder3Error] = useState<string | null>(null)
  // Border Switch3 ↔ Spine Switch3 line detail data state
  const [border3Spine3Items, setBorder3Spine3Items] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [border3Spine3Loading, setBorder3Spine3Loading] = useState<boolean>(false)
  const [border3Spine3Error, setBorder3Spine3Error] = useState<string | null>(null)
  // Spine Switch3 ↔ Service Switch line detail data state
  const [spine3ServiceItems, setSpine3ServiceItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [spine3ServiceLoading, setSpine3ServiceLoading] = useState<boolean>(false)
  const [spine3ServiceError, setSpine3ServiceError] = useState<string | null>(null)
  // Service Switch ↔ NS FW line detail data state
  const [serviceNsFwItems, setServiceNsFwItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [serviceNsFwLoading, setServiceNsFwLoading] = useState<boolean>(false)
  const [serviceNsFwError, setServiceNsFwError] = useState<string | null>(null)
  // CWAF ↔ Internet Module RGN line detail data state
  const [cwafInternetItems, setCwafInternetItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [cwafInternetLoading, setCwafInternetLoading] = useState<boolean>(false)
  const [cwafInternetError, setCwafInternetError] = useState<string | null>(null)
  // Spine Switch2 ↔ Leaf Switch2 line detail data state
  const [spine2Leaf2Items, setSpine2Leaf2Items] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [spine2Leaf2Loading, setSpine2Leaf2Loading] = useState<boolean>(false)
  const [spine2Leaf2Error, setSpine2Leaf2Error] = useState<string | null>(null)
  // Spine Switch ↔ Leaf Switch line detail data state
  const [spineLeafItems, setSpineLeafItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [spineLeafLoading, setSpineLeafLoading] = useState<boolean>(false)
  const [spineLeafError, setSpineLeafError] = useState<string | null>(null)
  // Spine Switch3 ↔ Leaf Switch3 line detail data state
  const [spine3Leaf3Items, setSpine3Leaf3Items] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [spine3Leaf3Loading, setSpine3Leaf3Loading] = useState<boolean>(false)
  const [spine3Leaf3Error, setSpine3Leaf3Error] = useState<string | null>(null)
  // Leaf Switch ↔ Combined Box line detail data state
  const [leafCombinedItems, setLeafCombinedItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [leafCombinedLoading, setLeafCombinedLoading] = useState<boolean>(false)
  const [leafCombinedError, setLeafCombinedError] = useState<string | null>(null)
  // Leaf Switch2 ↔ Combined Box line detail data state
  const [leaf2CombinedItems, setLeaf2CombinedItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [leaf2CombinedLoading, setLeaf2CombinedLoading] = useState<boolean>(false)
  const [leaf2CombinedError, setLeaf2CombinedError] = useState<string | null>(null)
  // Leaf Switch3 ↔ Combined Box line detail data state
  const [leaf3CombinedItems, setLeaf3CombinedItems] = useState<Array<{ identifier: string; identifier_name?: string; node_name?: string; interface_name?: string; type?: string; severity?: number }>>([])
  const [leaf3CombinedLoading, setLeaf3CombinedLoading] = useState<boolean>(false)
  const [leaf3CombinedError, setLeaf3CombinedError] = useState<string | null>(null)
  // DC LTM detail data state
  const [dcLtmItems, setDcLtmItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [dcLtmLoading, setDcLtmLoading] = useState<boolean>(false)
  const [dcLtmError, setDcLtmError] = useState<string | null>(null)
  // Leaf Switch detail data state
  const [leafSwitchItems, setLeafSwitchItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [leafSwitchLoading, setLeafSwitchLoading] = useState<boolean>(false)
  const [leafSwitchError, setLeafSwitchError] = useState<string | null>(null)
  // Leaf Switch2 detail data state
  const [leafSwitch2Items, setLeafSwitch2Items] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [leafSwitch2Loading, setLeafSwitch2Loading] = useState<boolean>(false)
  const [leafSwitch2Error, setLeafSwitch2Error] = useState<string | null>(null)
  // Leaf Switch3 detail data state
  const [leafSwitch3Items, setLeafSwitch3Items] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [leafSwitch3Loading, setLeafSwitch3Loading] = useState<boolean>(false)
  const [leafSwitch3Error, setLeafSwitch3Error] = useState<string | null>(null)
  // SVC Minior detail data state
  const [svcMiniorItems, setSvcMiniorItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [svcMiniorLoading, setSvcMiniorLoading] = useState<boolean>(false)
  const [svcMiniorError, setSvcMiniorError] = useState<string | null>(null)
  // SVC Pyroar detail data state
  const [svcPyroarItems, setSvcPyroarItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [svcPyroarLoading, setSvcPyroarLoading] = useState<boolean>(false)
  const [svcPyroarError, setSvcPyroarError] = useState<string | null>(null)
  // SVC Monferno detail data state
  const [svcMonfernoItems, setSvcMonfernoItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [svcMonfernoLoading, setSvcMonfernoLoading] = useState<boolean>(false)
  const [svcMonfernoError, setSvcMonfernoError] = useState<string | null>(null)
  // SVC QCash EDB detail data state
  const [svcQcashEdbItems, setSvcQcashEdbItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [svcQcashEdbLoading, setSvcQcashEdbLoading] = useState<boolean>(false)
  const [svcQcashEdbError, setSvcQcashEdbError] = useState<string | null>(null)
  // SVC Regice detail data state
  const [svcRegiceItems, setSvcRegiceItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [svcRegiceLoading, setSvcRegiceLoading] = useState<boolean>(false)
  const [svcRegiceError, setSvcRegiceError] = useState<string | null>(null)
  // RabbitMQ detail data state
  const [rabbitmqItems, setRabbitmqItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [rabbitmqLoading, setRabbitmqLoading] = useState<boolean>(false)
  const [rabbitmqError, setRabbitmqError] = useState<string | null>(null)
  
  // Nexus detail data state
  const [nexusItems, setNexusItems] = useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([])
  const [nexusLoading, setNexusLoading] = useState<boolean>(false)
  const [nexusError, setNexusError] = useState<string | null>(null)

  // Detail enable/disable states
  const [internetDetail, setInternetDetail] = useState<string | undefined>(undefined)
  const [ocpDetail, setOcpDetail] = useState<string | undefined>(undefined)
  const [cwafDetail, setCwafDetail] = useState<string | undefined>(undefined)
  const [ltmDetail, setLtmDetail] = useState<string | undefined>(undefined)
  const [gtmDetail, setGtmDetail] = useState<string | undefined>(undefined)
  const [redisDetail, setRedisDetail] = useState<string | undefined>(undefined)
  const [mongoDetail, setMongoDetail] = useState<string | undefined>(undefined)
  const [minioDetail, setMinioDetail] = useState<string | undefined>(undefined)
  const [edbDetail, setEdbDetail] = useState<string | undefined>(undefined)
  const [pdbDetail, setPdbDetail] = useState<string | undefined>(undefined)
  const [loggingDetail, setLoggingDetail] = useState<string | undefined>(undefined)
  const [surrounding2Detail, setSurrounding2Detail] = useState<string | undefined>(undefined)
  const [surroundingDetail, setSurroundingDetail] = useState<string | undefined>(undefined)
  const [coreDetail, setCoreDetail] = useState<string | undefined>(undefined)
  const [dmzDetail, setDmzDetail] = useState<string | undefined>(undefined)
  const [cofwDetail, setCofwDetail] = useState<string | undefined>(undefined)
  const [distDetail, setDistDetail] = useState<string | undefined>(undefined)
  const [spineDetail, setSpineDetail] = useState<string | undefined>(undefined)
  const [borderDetail, setBorderDetail] = useState<string | undefined>(undefined)
  const [pgPoolDetail, setPgPoolDetail] = useState<string | undefined>(undefined)
  const [pgBouncerEdbDetail, setPgBouncerEdbDetail] = useState<string | undefined>(undefined)
  const [pgBouncerPdbDetail, setPgBouncerPdbDetail] = useState<string | undefined>(undefined)
  const [dcLtmDetail, setDcLtmDetail] = useState<string | undefined>(undefined)
  const [leafSwitchDetail, setLeafSwitchDetail] = useState<string | undefined>(undefined)
  const [leafSwitch2Detail, setLeafSwitch2Detail] = useState<string | undefined>(undefined)
  const [leafSwitch3Detail, setLeafSwitch3Detail] = useState<string | undefined>(undefined)
  const [svcMiniorDetail, setSvcMiniorDetail] = useState<string | undefined>(undefined)
  const [svcPyroarDetail, setSvcPyroarDetail] = useState<string | undefined>(undefined)
  const [svcMonfernoDetail, setSvcMonfernoDetail] = useState<string | undefined>(undefined)
  const [svcQcashEdbDetail, setSvcQcashEdbDetail] = useState<string | undefined>(undefined)
  const [svcRegiceDetail, setSvcRegiceDetail] = useState<string | undefined>(undefined)
  const [accessDetail, setAccessDetail] = useState<string | undefined>(undefined)
  const [torDetail, setTorDetail] = useState<string | undefined>(undefined)
  const [gajahDetail, setGajahDetail] = useState<string | undefined>(undefined)
  const [svcSwitchDetail, setSvcSwitchDetail] = useState<string | undefined>(undefined)
  const [nsfwDetail, setNsfwDetail] = useState<string | undefined>(undefined)
  const [rabbitmqDetail, setRabbitmqDetail] = useState<string | undefined>(undefined)
  const [nexusDetail, setNexusDetail] = useState<string | undefined>(undefined)

  // Map backend response items to local severity keys
  const buildSeverityFromApi = useCallback((items: any[]): Record<string, number> => {
    const result: Record<string, number> = {};

    const setIf = (key: string, value: number | null) => {
      if (typeof value === 'number' && !Number.isNaN(value)) result[key] = value;
    };

    const max2 = (a: number | null, b: number | null) => {
      const vals = [a, b].filter((x): x is number => typeof x === 'number' && !Number.isNaN(x));
      return vals.length ? Math.max(...vals) : null;
    };

    // Map specific nodes to API component names
    setIf('bricams_domain', pickSeverity(items, 'node', 'dns_bricams'));
    setIf('cwaf', pickSeverity(items, 'node', 'cwaf'));
    setIf('internet_module_rgn', pickSeverity(items, 'node', 'internet_module'));
    setIf('gtm', pickSeverity(items, 'node', 'gtm'));
    setIf('ltm', pickSeverity(items, 'node', 'ltm'));
    setIf('dmz_fw', pickSeverity(items, 'node', 'dmz_fw'));
    setIf('core_switch', pickSeverity(items, 'node', 'core_switch'));
    setIf('ocp', pickSeverity(items, 'node', 'ocp'));
    setIf('rabbitmq', pickSeverity(items, 'node', 'rabbitmq'));
    setIf('nexus', pickSeverity(items, 'node', 'nexus'));
    setIf('minio', pickSeverity(items, 'node', 'minio'));
    setIf('redis', pickSeverity(items, 'node', 'redis'));
    setIf('edb', pickSeverity(items, 'node', 'edb'));
    setIf('pdb', pickSeverity(items, 'node', 'pdb'));
    setIf('logging', pickSeverity(items, 'node', 'logging'));
    setIf('surrounding', pickSeverity(items, 'node', 'surrounding_2'));
    setIf('surrounding2', pickSeverity(items, 'node', 'surrounding'));
    setIf('mongodb', pickSeverity(items, 'node', 'mongodb'));
    setIf('fw_gajah_mada', pickSeverity(items, 'node', 'fw_gajahmada'));
    setIf('distribution_switch', pickSeverity(items, 'node', 'distribution_switch'));
    setIf('dc_ltm', pickSeverity(items, 'node', 'dc_ltm'));//belum ada
    setIf('co_fw', pickSeverity(items, 'node', 'core_firewall'));
    setIf('access_switch', pickSeverity(items, 'node', 'access_switch'));
    setIf('border_switch', pickSeverity(items, 'node', 'border_switch'));
    setIf('spine_switch', pickSeverity(items, 'node', 'spine_switch'));//belum ada
    setIf('leaf_switch', pickSeverity(items, 'node', 'leaf_1'));//belum ada
    setIf('tor_switch', pickSeverity(items, 'node', 'tor_switch'));
    setIf('border_switch2', pickSeverity(items, 'node', 'border_switch'));
    setIf('border_switch3', pickSeverity(items, 'node', 'border_switch'));
    setIf('spine_switch2', pickSeverity(items, 'node', 'spine_switch'));
    setIf('leaf_switch2', pickSeverity(items, 'node', 'leaf_2'));//belum ada
    setIf('spine_switch3', pickSeverity(items, 'node', 'spine_switch'));//belum ada
    setIf('leaf_switch3', pickSeverity(items, 'node', 'leaf_3'));//belum ada
    setIf('service_switch', pickSeverity(items, 'node', 'service_switch'));
    setIf('ns_fw', pickSeverity(items, 'node', 'fw_non_sslo'));

    // New DNS nodes mapping
    setIf('svc_minior', pickSeverity(items, 'node', 'dns_minior'));
    setIf('svc_pyroar', pickSeverity(items, 'node', 'dns_pyroar'));
    setIf('svc_monferno', pickSeverity(items, 'node', 'dns_monferno'));
    setIf('svc_qcash_edb', pickSeverity(items, 'node', 'dns_qcash_edb'));
    setIf('svc_regice', pickSeverity(items, 'node', 'dns_regice'));

    // Map lines
    setIf('cwaf_internet_connection', pickSeverity(items, 'line', 'line_cwaf_to_internet'));
    setIf('internet_gtm_connection', pickSeverity(items, 'line', 'line_internet_to_gtm'));
    setIf('gtm_ltm_connection', pickSeverity(items, 'line', 'line_gtm_to_ltm'));
    setIf('ltm_dmz_fw_connection', pickSeverity(items, 'line', 'line_ltm_to_dmz_fw'));
    setIf('dmz_fw_core_switch_connection', pickSeverity(items, 'line', 'line_dmz_fw_to_core_switch'));
    setIf('core_switch_backbone', pickSeverity(items, 'line', 'line_core_switch_to_distribution_switch'));
    setIf('dc_ltm_distribution_switch_connection', pickSeverity(items, 'line', 'line_distribution_switch_to_dc_ltm'));
    setIf('distribution_switch_co_fw_connection', pickSeverity(items, 'line', 'line_distribution_switch_to_core_firewall'));
    setIf('co_fw_access_switch_connection', pickSeverity(items, 'line', 'line_core_firewall_to_access_switch'));
    setIf('access_switch_border_switch_connection', pickSeverity(items, 'line', 'line_access_switch_to_border_switch'));
    setIf('border_switch_spine_connection', pickSeverity(items, 'line', 'line_border_switch_to_spine_switch'));
    setIf('spine_switch_leaf_connection', pickSeverity(items, 'line', 'line_spine_switch_to_leaf_switch_1'));
    setIf('access_switch_tor_connection', pickSeverity(items, 'line', 'line_access_switch_to_tor_switch'));
    setIf('horizontal_bus_distribution_border2', pickSeverity(items, 'line', 'line_core_switch_to_border_switch'));
    setIf('border_switch2_fw_gajah_mada_connection', pickSeverity(items, 'line', 'line_border_switch_to_fw_gajahmada'));
    setIf('border_switch2_spine_switch2_connection', pickSeverity(items, 'line', 'line_border_switch_to_spine_switch'));
    setIf('fw_gajah_mada_border_switch3_connection', pickSeverity(items, 'line', 'line_core_switch_to_border_switch'));
    setIf('border_switch3_spine_switch3_connection', pickSeverity(items, 'line', 'line_border_switch_to_spine_switch'));
    setIf('spine_switch3_service_switch_connection', pickSeverity(items, 'line', 'line_spine_switch_to_service_switch'));
    setIf('service_switch_ns_fw_connection', pickSeverity(items, 'line', 'line_service_switch_to_fw_non_sslo'));
    setIf('tor_switch_combined_box_connection', pickSeverity(items, 'line', 'line_tor_switch_to_apps'));
    setIf('spine_switch2_leaf_switch2_connection', pickSeverity(items, 'line', 'line_spine_switch_to_leaf_switch_2'));
    setIf('spine_switch3_leaf_switch3_connection', pickSeverity(items, 'line', 'line_spine_switch_to_leaf_switch_3'));
    setIf('leaf_switch_combined_box_connection', pickSeverity(items, 'line', 'line_leaf_switch_1_to_apps'));
    setIf('leaf_switch2_combined_box_connection', pickSeverity(items, 'line', 'line_leaf_switch_2_to_apps'));
    setIf('leaf_switch3_combined_box_connection', pickSeverity(items, 'line', 'line_leaf_switch_3_to_apps'));
    // Map switch hub connections
    setIf('switch_hub', pickSeverity(items, 'node', 'switch_hub'));
    setIf('switch_hub_to_ocp_connection', pickSeverity(items, 'line', 'line_ocp'));
    // Map EDB/PDB helpers labels if backend provides them (optional)
    setIf('pg_pool', pickSeverity(items, 'node', 'pg_pool'));
    setIf('pg_bouncer_edb', pickSeverity(items, 'node', 'pg_bouncer'));
    setIf('pg_bouncer_pdb', pickSeverity(items, 'node', 'pg_bouncer_pdb'));
    // Map new OCP->pg lines if backend defines them
    setIf('ocp_pg_pool_connection', pickSeverity(items, 'line', 'line_apps_to_pgpool'));
    setIf('ocp_pg_bouncer_connection', pickSeverity(items, 'line', 'line_apps_to_pgbouncer'));
    setIf('ocp_pg_bouncer_pdb_connection', pickSeverity(items, 'line', 'line_apps_to_pgbouncer_pdb'));
    setIf('pg_pool_to_edb_connection', pickSeverity(items, 'line', 'line_pgpool_to_edb'));
    setIf('pg_bouncer_edb_to_edb_connection', pickSeverity(items, 'line', 'line_pgbouncer_to_edb'));
    setIf('pg_bouncer_pdb_to_pdb_connection', pickSeverity(items, 'line', 'line_pgbouncer_pdb_to_pdb'));
    setIf('ocp_minio_connection', pickSeverity(items, 'line', 'line_apps_to_minio'));
    setIf('ocp_redis_connection', pickSeverity(items, 'line', 'line_apps_to_redis'));
    setIf('ocp_edb_connection', pickSeverity(items, 'line', 'line_apps_to_edb'));
    setIf('ocp_pdb_connection', pickSeverity(items, 'line', 'line_apps_to_pdb'));
    setIf('ocp_logging_connection', pickSeverity(items, 'line', 'line_apps_to_logging'));
    setIf('ocp_mongodb_connection', pickSeverity(items, 'line', 'line_apps_to_mongo'));
    setIf('ocp_surrounding_connection', pickSeverity(items, 'line', 'line_apps_to_surrounding_2'));
    setIf('ocp_surrounding2_connection', pickSeverity(items, 'line', 'line_apps_to_surrounding_1'));

    //Map Line DNS to DC LTM
    setIf('svc_minior_to_minio', pickSeverity(items, 'line', 'line_minior_to_minio'));
    setIf('svc_pyroar_to_pdb', pickSeverity(items, 'line', 'line_pyroar_to_pdb'));
    setIf('svc_monferno_to_mongodb', pickSeverity(items, 'line', 'line_monferno_to_mongodb'));
    setIf('svc_qcash_edb_to_edb', pickSeverity(items, 'line', 'line_qcash-edb_to_edb'));
    setIf('svc_regice_to_redis', pickSeverity(items, 'line', 'line_regice_to_redis'));
    setIf('dc_ltm_to_svc_minior', pickSeverity(items, 'line', 'line_dc_ltm_to_minior'));
    setIf('dc_ltm_to_svc_pyroar', pickSeverity(items, 'line', 'line_dc_ltm_to_pyroar'));
    setIf('dc_ltm_to_svc_monferno', pickSeverity(items, 'line', 'line_dc_ltm_to_monferno'));
    setIf('dc_ltm_to_svc_qcash_edb', pickSeverity(items, 'line', 'line_dc_ltm_to_qcash_edb'));
    setIf('dc_ltm_to_svc_regice', pickSeverity(items, 'line', 'line_dc_ltm_to_regice'));

    //Map line OCP to DNS
    setIf('ocp_to_svc_minior', pickSeverity(items, 'line', 'line_apps_to_minior'));
    setIf('ocp_to_svc_pyroar', pickSeverity(items, 'line', 'line_apps_to_pyroar'));
    setIf('ocp_to_svc_monferno', pickSeverity(items, 'line', 'line_apps_to_monferno'));
    setIf('ocp_to_svc_qcash_edb', pickSeverity(items, 'line', 'line_apps_to_qcash-edb'));
    setIf('ocp_to_svc_regice', pickSeverity(items, 'line', 'line_apps_to_regice'));

    return result;
  }, []);

  // Process latest alerts for ProblemBreakdownPanel
  const problemItems = React.useMemo(() => {
    console.log('🔄 Processing problemItems, latestAlerts.length:', latestAlerts.length);
    console.log('🔄 Latest alerts data:', latestAlerts);
    
    // Use latest alerts data if available
    if (latestAlerts.length > 0) {
      const processedItems = latestAlerts
        .map((alert, index) => {
          console.log(`🔄 Processing alert ${index}:`, alert);
          
          // Extract component type from detail if title is empty
          let title = alert.title;
          if (!title || title.trim() === '') {
            // Keep title empty if it's empty - same as main-page.tsx
          }

          const processedItem = {
            id: `alert-${index}`,
            title: title,
            subtitle: alert.detail || 'No details',
            ip: '', // Not available in latest alert response
            sev: convertSeverityToNumber(alert.severity),
            desc: alert.desc || 'No description available',
            time: alert.time || 'Unknown time'
          };
          
          console.log(`🔄 Processed item ${index}:`, processedItem);
          return processedItem;
        })
        .filter((item) => {
          const shouldShow = item.sev > 0;
          console.log(`🔄 Filtering item ${item.id}: sev=${item.sev}, shouldShow=${shouldShow}`);
          return shouldShow;
        }) // Only show items with severity > 0
        .sort((a, b) => b.sev - a.sev);
      
      console.log('✅ Processed problemItems:', processedItems.length, 'items');
      console.log('✅ Final processedItems:', processedItems);
      return processedItems;
    }

    console.log('❌ No alerts available, returning empty array');
    // Return empty array if no alerts available
    return [];
  }, [latestAlerts, severity]);

  // Create React Flow nodes - Two nodes from the diagram
  const initialNodes: Node[] = useMemo(() => [
    // Domain Node - Left side (bricams.bri.co.id)
    {
      id: 'bricams_domain',
      type: 'networkDevice',
      position: { x: 200, y: 100 },
      data: {
        nodeId: 'bricams_domain',
        label: 'bricams.bri.co.id',
        icon: '/assets/dashboard/overview/logo-qlola2.png',
        severity: severity.bricams_domain
      },
    },
    // CWAF Node - Top center
    {
      id: 'cwaf',
      type: 'networkDevice',
      position: { x: 400, y: 100 },
      data: {
        nodeId: 'cwaf',
        label: 'CWAF',
        icon: '/assets/dashboard/overview-qcash/cwaf.png',
        severity: severity.cwaf
      },
    },
    // Internet Module RGN Node - Below CWAF
    {
      id: 'internet_module_rgn',
      type: 'networkDevice',
      position: { x: 400, y: 345 },
      data: {
        nodeId: 'internet_module_rgn',
        label: 'Internet \nModule RGN',
        icon: '/assets/dashboard/overview-qcash/internet.png',
        severity: severity.internet_module_rgn
      },
    },
    // GTM Node - Right side of Internet Module RGN
    {
        id: 'gtm',
        type: 'networkDevice',
        position: { x: 600, y: 350 },
        data: {
          nodeId: 'gtm',
          label: 'GTM',
          icon: '/assets/dashboard/overview-qcash/load-balancer.png',
          severity: severity.gtm
        },
      },
      
    // LTM Node - Right side of GTM
    {
      id: 'ltm',
      type: 'networkDevice',
      position: { x: 800, y: 350 },
      data: {
        nodeId: 'ltm',
        label: 'LTM',
        icon: '/assets/dashboard/overview-qcash/load-balancer.png',
        severity: severity.ltm
      },
    },
    // DMZ FW Node - Bottom of LTM
    {
      id: 'dmz_fw',
      type: 'networkDevice',
      position: { x: 800, y: 555 },
      data: {
        nodeId: 'dmz_fw',
        label: 'DMZ FW',
        icon: '/assets/dashboard/overview-qcash/firewall.png',
        severity: severity.dmz_fw
      },
    },
    // Core Switch Node - Right side of DMZ FW
    {
      id: 'core_switch',
      type: 'networkDevice',
      position: { x: 1000, y: 550 },
      data: {
        nodeId: 'core_switch',
        label: 'Core \nSwitch',
        icon: '/assets/dashboard/overview-qcash/core.png',
        severity: severity.core_switch
      },
    },
    // Distribution Switch Node - Bottom of Core Switch
    {
      id: 'distribution_switch',
      type: 'networkDevice',
      position: { x: 1000, y: 850 },
      data: {
        nodeId: 'distribution_switch',
        label: 'Distribution \n Switch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.distribution_switch
      },
    },
    // DC LTM Node - Right side of Distribution Switch
    {
      id: 'dc_ltm',
      type: 'networkDevice',
      position: { x: 800, y: 856 },
      data: {
        nodeId: 'dc_ltm',
        label: 'DC LTM',
        icon: '/assets/dashboard/overview-qcash/load-balancer.png',
        severity: severity.dc_ltm
      },
    },
    // CO FW Node - Bottom of Distribution Switch
    {
      id: 'co_fw',
      type: 'networkDevice',
      position: { x: 1000, y: 1050 },
      data: {
        nodeId: 'co_fw',
        label: 'CO FW',
        icon: '/assets/dashboard/overview-qcash/firewall.png',
        severity: severity.co_fw
      },
    },
    // Access Switch Node - Bottom of CO FW
    {
      id: 'access_switch',
      type: 'networkDevice',
      position: { x: 1000, y: 1250 },
      data: {
        nodeId: 'access_switch',
        label: 'Access \nSwitch',
        icon: '/assets/dashboard/overview-qcash/Core-switch.png',
        severity: severity.access_switch
      },
    },
    // Border Switch Node - Right side of Access Switch
    {
      id: 'border_switch',
      type: 'networkDevice',
      position: { x: 1180, y: 1250 },
      data: {
        nodeId: 'border_switch',
        label: 'Border \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.border_switch
      },
    },
    // spine switch node - bottom of border switch
    {
      id: 'spine_switch',
      type: 'networkDevice',
      position: { x: 1180, y: 1450 },
      data: {
        nodeId: 'spine_switch',
        label: 'Spine \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.spine_switch
      },
    },
    // leaf switch node - bottom of spine switch
    {
      id: 'leaf_switch',
      type: 'networkDevice',
      position: { x: 1180, y: 1650 },
      data: {
        nodeId: 'leaf_switch',
        label: 'Leaf \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.leaf_switch
      },
    },
    // tor switch node - right side of leaf switch
    {
      id: 'tor_switch',
      type: 'networkDevice',
      position: { x: 1000, y: 1650 },
      data: {
        nodeId: 'tor_switch',
        label: 'TOR \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.tor_switch
      },
    },
    // Border Switch 2 Node - Middle bottom row
    {
      id: 'border_switch2',
      type: 'networkDevice',
      position: { x: 1445, y: 850 },
      data: {
        nodeId: 'border_switch2',
        label: 'Border \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.border_switch2
      },
    },
    // FW Gajah Mada Node - Right side of Border Switch 2
    // {
    //   id: 'fw_gajah_mada',
    //   type: 'networkDevice',
    //   position: { x: 1640, y: 850 },
    //   data: {
    //     nodeId: 'fw_gajah_mada',
    //     label: 'FW \nGajah Mada',
    //     icon: '/assets/dashboard/overview-qcash/firewall.png',
    //     severity: severity.fw_gajah_mada
    //   },
    // },
    // Border Switch 3 Node - Rightmost
    {
      id: 'border_switch3',
      type: 'networkDevice',
      position: { x: 1800, y: 850 },
      data: {
        nodeId: 'border_switch3',
        label: 'Border \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.border_switch3
      },
    },
    // Spine Switch 2 Node - Below Border Switch 2
    {
      id: 'spine_switch2',
      type: 'networkDevice',
      position: { x: 1445, y: 1250 },
      data: {
        nodeId: 'spine_switch2',
        label: 'Spine \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.spine_switch2
      },
    },
    // Leaf Switch 2 Node - Below Spine Switch 2
    {
      id: 'leaf_switch2',
      type: 'networkDevice',
      position: { x: 1445, y: 1650 },
      data: {
        nodeId: 'leaf_switch2',
        label: 'Leaf \nSwitch 2',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.leaf_switch2
      },
    },
    // Spine Switch 3 Node - Below Border Switch 3
    {
      id: 'spine_switch3',
      type: 'networkDevice',
      position: { x: 1800, y: 1250 },
      data: {
        nodeId: 'spine_switch3',
        label: 'Spine \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.spine_switch3
      },
    },
    // Service Switch Node - Right side of Spine Switch 3
    {
      id: 'service_switch',
      type: 'networkDevice',
      position: { x: 2000, y: 1250 },
      data: {
        nodeId: 'service_switch',
        label: 'Service \nSwitch',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.service_switch
      },
    },
    // Leaf Switch 3 Node - Below Spine Switch 3
    {
      id: 'leaf_switch3',
      type: 'networkDevice',
      position: { x: 1800, y: 1650 },
      data: {
        nodeId: 'leaf_switch3',
        label: 'Leaf \nSwitch 3',
        icon: '/assets/dashboard/overview-qcash/switch.png',
        severity: severity.leaf_switch3
      },
    },
    // NS FW (Non SSLO) Node - Below Service Switch
    {
      id: 'ns_fw',
      type: 'networkDevice',
      position: { x: 2000, y: 1450 },
      data: {
        nodeId: 'ns_fw',
        label: 'NS FW \n(Non SSLO)',
        icon: '/assets/dashboard/overview-qcash/firewall.png',
        severity: severity.ns_fw
      },
    },
    // Small circle node - connection hub between switches and OCP
    {
      id: 'switch_hub',
      type: 'chipNode',
      position: { x: 1475, y: 1830 },
      data: {
        nodeId: 'switch_hub',
        label: '',
        severity: severity.switch_hub
      }
    },
    {
      id: 'ocp',
      type: 'networkDevice',
      position: { x: 1445, y: 1905 },
      data: {
        nodeId: 'ocp',
        label: 'OCP',
        icon: '/assets/dashboard/overview-qcash/ocp.png',
        severity: severity.ocp
      },
    },
    // RabbitMQ Node - Central orchestrator at top
    {
      id: 'rabbitmq',
      type: 'networkDevice',
      position: { x: 1600, y: 1905 },
      data: {
        nodeId: 'rabbitmq',
        label: 'RabbitMQ',
        icon: '/assets/dashboard/overview-qcash/rabbitmq.png',
        severity: severity.rabbitmq
      },
    },
    // Nexus Node - Central storage at top
    {
      id: 'nexus',
      type: 'networkDevice',
      position: { x: 1750, y: 1905 },
      data: {
        nodeId: 'nexus',
        label: 'Nexus',
        icon: '/assets/dashboard/overview-qcash/nexus.png',
        severity: severity.nexus
      },
    },
    // Minio Node - Object storage
    {
      id: 'minio',
      type: 'networkDevice',
      position: { x: 900, y: 2150 },
      data: {
        nodeId: 'minio',
        label: 'Minio',
        icon: '/assets/dashboard/overview-qcash/minio.png',
        severity: severity.minio
      },
    },
    // PDB Node with pg bouncer
    {
      id: 'pdb',
      type: 'networkDevice',
      position: { x: 1120, y: 2150 },
      data: {
        nodeId: 'pdb',
        label: 'PDB',
        icon: '/assets/dashboard/overview-qcash/pdb2.png',
        severity: severity.pdb
      },
    },
    // pg bouncer (for PDB) near PDB bus
    {
      id: 'pg_bouncer_pdb',
      type: 'chipNode',
      position: { x: 1020, y: 2150 },
      data: {
        nodeId: 'pg_bouncer_pdb',
        label: 'pg bouncer',
        severity: severity.pg_bouncer_pdb
      }
    },
    // MongoDB Node
    {
      id: 'mongodb',
      type: 'networkDevice',
      position: { x: 1220, y: 2150 },
      data: {
        nodeId: 'mongodb',
        label: 'Mongo DB',
        icon: '/assets/dashboard/overview-qcash/mongodb.png',
        severity: severity.mongodb
      },
    },
    // EDB Node with pg pool
    {
      id: 'edb',
      type: 'networkDevice',
      position: { x: 1470, y: 2150 },
      data: {
        nodeId: 'edb',
        label: 'EDB',
        icon: '/assets/dashboard/overview-qcash/edb.png',
        severity: severity.edb
      },
    },
    // pg pool (label) near EDB bus
    {
      id: 'pg_pool',
      type: 'chipNode',
      position: { x: 1400, y: 2150 },
      data: {
        nodeId: 'pg_pool',
        label: 'pg pool',
        severity: severity.pg_pool
      }
    },
    // pg bouncer (for EDB) near EDB bus
    {
      id: 'pg_bouncer_edb',
      type: 'chipNode',
      position: { x: 1570, y: 2150 },
      data: {
        nodeId: 'pg_bouncer_edb',
        label: 'pg bouncer',
        severity: severity.pg_bouncer_edb
      }
    },
    // Redis Node
    {
      id: 'redis',
      type: 'networkDevice',
      position: { x: 1650, y: 2150 },
      data: {
        nodeId: 'redis',
        label: 'Redis',
        icon: '/assets/dashboard/overview-qcash/redis.png',
        severity: severity.redis
      },
    },
    // Logging Node
    {
      id: 'logging',
      type: 'networkDevice',
      position: { x: 1850, y: 2150 },
      data: {
        nodeId: 'logging',
        label: 'Logging',
        icon: '/assets/dashboard/overview-qcash/log.png',
        severity: severity.logging
      },
    },
    // Surrounding nodes
    {
      id: 'surrounding',
      type: 'networkDevice',
      position: { x: 750, y: 2150},
      data: {
        nodeId: 'surrounding',
        label: 'Surrounding 2',
        icon: '/assets/dashboard/overview-qcash/surrounding.png',
        severity: severity.surrounding
      },
    },
    {
      id: 'surrounding2',
      type: 'networkDevice',
      position: { x: 1950, y: 2150 },
      data: {
        nodeId: 'surrounding2',
        label: 'Surrounding',
        icon: '/assets/dashboard/overview-qcash/surrounding.png',
        severity: severity.surrounding2
      },
    },
    // Left-of DC LTM host rectangles (based on provided diagram)
    {
      id: 'svc_minior',
      type: 'rectNode',
      position: { x: 700, y: 2400 },
      data: { 
        nodeId: 'svc_minior', 
        title: 'minior.addons cms bri.co.id', 
        subtitle: '172.18.49.103', 
        severity: severity.svc_minior
      }
    },

    {
      id: 'svc_pyroar',
      type: 'rectNode',
      position: { x: 650, y: 2450 },
      data: { 
        nodeId: 'svc_pyroar', 
        title: 'pyroar.addons cms bri.co.id', 
        subtitle: '172.18.49.100', 
        severity: severity.svc_pyroar
      }
    },

    {
      id: 'svc_monferno',
      type: 'rectNode',
      position: { x: 600, y: 2500 },
      data: { 
        nodeId: 'svc_monferno', 
        title: 'monferno.addons cms bri.co.id', 
        subtitle: '172.18.49.101', 
        severity: severity.svc_monferno
      }
    },

    {
      id: 'svc_qcash_edb',
      type: 'rectNode',
      position: { x: 550, y: 2550 },
      data: { 
        nodeId: 'svc_qcash_edb', 
        title: 'qcash-edb bri.co.id', 
        subtitle: '172.24.58.130', 
        severity: severity.svc_qcash_edb
      }
    },

    {
      id: 'svc_regice',
      type: 'rectNode',
      position: { x: 500, y: 2600 },
      data: { 
        nodeId: 'svc_regice', 
        title: 'regice.addons cms bri.co.id', 
        subtitle: '172.18.49.95', 
        severity: severity.svc_regice
      }
    },
  ], [severity])
  

  // Create React Flow edges - Connections between nodes
  const initialEdges: Edge[] = useMemo(() => [
    // Horizontal connection: Domain -> CWAF (right to left)
    {
      id: 'domain_cwaf_connection',
      source: 'bricams_domain',
      sourceHandle: 'right',
      target: 'cwaf',
      targetHandle: 'left',
      animated: severity.domain_cwaf_connection >= 0,
      style: { 
        stroke: getLineColor(severity.domain_cwaf_connection),
        strokeWidth: 4
      },
    },
    // Vertical connection: CWAF -> Internet Module RGN (top to bottom)
    {
      id: 'cwaf_internet_connection',
      source: 'cwaf',
      sourceHandle: 'bottom',
      target: 'internet_module_rgn',
      targetHandle: 'top',
      animated: severity.cwaf_internet_connection >= 0,
      style: { 
        stroke: getLineColor(severity.cwaf_internet_connection),
        strokeWidth: 4
      },
    },
    // Vertical connection: Internet Module RGN -> GTM (top to bottom)
    {
      id: 'internet_gtm_connection',
      source: 'internet_module_rgn',
      sourceHandle: 'right',
      target: 'gtm',
      targetHandle: 'left',
      animated: severity.internet_gtm_connection >= 0,
      style: { 
        stroke: getLineColor(severity.internet_gtm_connection),
        strokeWidth: 4
      },
    },
    // Vertical connection: GTM -> LTM (top to bottom)
    {
      id: 'gtm_ltm_connection',
      source: 'gtm',
      sourceHandle: 'right',
      target: 'ltm',
      targetHandle: 'left',
      animated: severity.gtm_ltm_connection >= 0,
      style: { 
        stroke: getLineColor(severity.gtm_ltm_connection),
        strokeWidth: 4
      },
      interactionWidth: 24,
    },
    // Vertical connection: LTM -> DMZ FW (top to bottom)
    {
      id: 'ltm_dmz_fw_connection',
      source: 'ltm',
      sourceHandle: 'bottom',
      target: 'dmz_fw',
      targetHandle: 'top',
      animated: severity.ltm_dmz_fw_connection >= 0,
      style: { 
        stroke: getLineColor(severity.ltm_dmz_fw_connection),
        strokeWidth: 4
      },
      interactionWidth: 24,
    },
    // Vertical connection: DMZ FW -> Core Switch (top to bottom)
    {
      id: 'dmz_fw_core_switch_connection',
      source: 'dmz_fw',
      sourceHandle: 'right',
      target: 'core_switch',
      targetHandle: 'left',
      animated: severity.dmz_fw_core_switch_connection >= 0,
      style: { 
        stroke: getLineColor(severity.dmz_fw_core_switch_connection),
        strokeWidth: 4
      },
      interactionWidth: 24,
    },
    // Vertical connection: Core Switch -> Distribution Switch (top to bottom)
    {
      id: 'core_switch_backbone',
      source: 'core_switch',
      sourceHandle: 'bottom',
      target: 'distribution_switch',
      targetHandle: 'top',
      animated: severity.core_switch_backbone >= 0,
      style: { 
        stroke: getLineColor(severity.core_switch_backbone),
        strokeWidth: 4
      },
      interactionWidth: 24,
    },
    // horizontal connection: DC LTM -> Distribution Switch (left to right)
    {
      id: 'dc_ltm_distribution_switch_connection',
      source: 'distribution_switch',
      sourceHandle: 'left',
      target: 'dc_ltm',
      targetHandle: 'right_in',
      animated: severity.dc_ltm_distribution_switch_connection >= 0,
      style: { 
        stroke: getLineColor(severity.dc_ltm_distribution_switch_connection),
        strokeWidth: 4
      },
    },
    // vertical connection: Distribution Switch -> CO FW (top to bottom)
    {
      id: 'distribution_switch_co_fw_connection',
      source: 'distribution_switch',
      sourceHandle: 'bottom',
      target: 'co_fw',
      targetHandle: 'top',
      animated: severity.distribution_switch_co_fw_connection >= 0,
      style: { 
        stroke: getLineColor(severity.distribution_switch_co_fw_connection),
        strokeWidth: 4
      },
      interactionWidth: 24,
    },
    // vertical connection: CO FW -> Access Switch (top to bottom)
    {
      id: 'co_fw_access_switch_connection',
      source: 'co_fw',
      sourceHandle: 'bottom',
      target: 'access_switch',
      targetHandle: 'top',
      animated: severity.co_fw_access_switch_connection >= 0,
      style: { 
        stroke: getLineColor(severity.co_fw_access_switch_connection),
        strokeWidth: 4
      },
      interactionWidth: 24,
    },
    // horizontal connection: Access Switch -> Border Switch (right to left)
    {
      id: 'access_switch_border_switch_connection',
      source: 'access_switch',
      sourceHandle: 'right',
      target: 'border_switch',
      targetHandle: 'left',
      animated: severity.access_switch_border_switch_connection >= 0,
      style: { 
        stroke: getLineColor(severity.access_switch_border_switch_connection),
        strokeWidth: 4
      },
      interactionWidth: 24,
    },
    // vertical connection: Border Switch -> Spine Switch (top to bottom)
    {
      id: 'border_switch_spine_connection',
      source: 'border_switch',
      sourceHandle: 'bottom',
      target: 'spine_switch',
      targetHandle: 'top',
      animated: severity.border_switch_spine_connection >= 0,
      style: { 
        stroke: getLineColor(severity.border_switch_spine_connection),
        strokeWidth: 4
      },
      interactionWidth: 24,
    },
    // vertical connection: Spine Switch -> Leaf Switch (top to bottom)
    {
      id: 'spine_switch_leaf_connection',
      source: 'spine_switch',
      sourceHandle: 'bottom',
      target: 'leaf_switch',
      targetHandle: 'top',
      animated: severity.spine_switch_leaf_connection >= 0,
      style: { 
        stroke: getLineColor(severity.spine_switch_leaf_connection),
        strokeWidth: 4
      },
    },
     // vertical connection: Access Switch -> TOR Switch (top to bottom)
     {
       id: 'access_switch_tor_connection',
       source: 'access_switch',
       sourceHandle: 'bottom',
       target: 'tor_switch',
       targetHandle: 'top',
       animated: severity.access_switch_tor_connection >= 0,
       style: { 
         stroke: getLineColor(severity.access_switch_tor_connection),
         strokeWidth: 4
       },
       interactionWidth: 24,
     },
     // Core Switch vertical backbone extending down
     {
       id: 'core_switch_backbone',
       source: 'core_switch',
       sourceHandle: 'bottom',
       target: 'distribution_switch',
       targetHandle: 'top',
       animated: severity.core_switch_backbone >= 0,
       style: { 
         stroke: getLineColor(severity.core_switch_backbone || 0),
         strokeWidth: 4
       },
     },
     // Core Switch to Border Switch 2 connection (L-shaped)
     {
       id: 'horizontal_bus_distribution_border2',
       source: 'core_switch',
       sourceHandle: 'bottom',
       target: 'border_switch2',
       targetHandle: 'top',
       animated: severity.horizontal_bus_distribution_border2 >= 0,
       type: 'step',
       pathOptions: { 
         borderRadius: 0
       },
       style: { 
         stroke: getLineColor(severity.horizontal_bus_distribution_border2 || 0),
         strokeWidth: 4
       },
     },
     // Border Switch 2 to FW Gajah Mada connection
    //  {
    //    id: 'border_switch2_fw_gajah_mada_connection',
    //    source: 'border_switch2',
    //    sourceHandle: 'right',
    //    target: 'fw_gajah_mada',
    //    targetHandle: 'left',
    //    animated: severity.border_switch2_fw_gajah_mada_connection >= 0,
    //    style: { 
    //      stroke: getLineColor(severity.border_switch2_fw_gajah_mada_connection),
    //      strokeWidth: 4
    //    },
    //  },
     // Core Switch to Border Switch 3 connection (L-grained)
     {
       id: 'fw_gajah_mada_border_switch3_connection',
       source: 'core_switch',
       sourceHandle: 'bottom',
       target: 'border_switch3',
       targetHandle: 'top',
       animated: severity.core_switch_border_switch3_connection >= 0,
       type: 'step',
       pathOptions: { 
         borderRadius: 0
       },
       style: { 
         stroke: getLineColor(severity.fw_gajah_mada_border_switch3_connection),
         strokeWidth: 4
       },
       },
       // Vertical connection: Border Switch 2 -> Spine Switch 2 (top to bottom)
       {
         id: 'border_switch2_spine_switch2_connection',
         source: 'border_switch2',
         sourceHandle: 'bottom',
         target: 'spine_switch2',
         targetHandle: 'top',
         animated: severity.border_switch2_spine_switch2_connection >= 0,
         style: { 
           stroke: getLineColor(severity.border_switch2_spine_switch2_connection),
           strokeWidth: 4
         },
       },
       // Vertical connection: Spine Switch 2 -> Leaf Switch 2 (top to bottom)
       {
         id: 'spine_switch2_leaf_switch2_connection',
         source: 'spine_switch2',
         sourceHandle: 'bottom',
         target: 'leaf_switch2',
         targetHandle: 'top',
         animated: severity.spine_switch2_leaf_switch2_connection >= 0,
         style: { 
           stroke: getLineColor(severity.spine_switch2_leaf_switch2_connection),
           strokeWidth: 4
         },
       },
       // Vertical connection: Border Switch 3 -> Spine Switch 3 (top to bottom)
       {
         id: 'border_switch3_spine_switch3_connection',
         source: 'border_switch3',
         sourceHandle: 'bottom',
         target: 'spine_switch3',
         targetHandle: 'top',
         animated: severity.border_switch3_spine_switch3_connection >= 0,
         style: { 
           stroke: getLineColor(severity.border_switch3_spine_switch3_connection),
           strokeWidth: 4
         },
       },
       // Horizontal connection: Spine Switch 3 -> Service Switch (left to right)
       {
         id: 'spine_switch3_service_switch_connection',
         source: 'spine_switch3',
         sourceHandle: 'right',
         target: 'service_switch',
         targetHandle: 'left',
         animated: severity.spine_switch3_service_switch_connection >= 0,
         style: { 
           stroke: getLineColor(severity.spine_switch3_service_switch_connection),
           strokeWidth: 4
         },
       },
       // Vertical connection: Spine Switch 3 -> Leaf Switch 3 (top to bottom)
       {
         id: 'spine_switch3_leaf_switch3_connection',
         source: 'spine_switch3',
         sourceHandle: 'bottom',
         target: 'leaf_switch3',
         targetHandle: 'top',
         animated: severity.spine_switch3_leaf_switch3_connection >= 0,
         style: { 
           stroke: getLineColor(severity.spine_switch3_leaf_switch3_connection),
           strokeWidth: 4
         },
       },
       // Vertical connection: Service Switch -> NS FW (top to bottom)
       {
         id: 'service_switch_ns_fw_connection',
         source: 'service_switch',
         sourceHandle: 'bottom',
         target: 'ns_fw',
         targetHandle: 'top',
         animated: severity.service_switch_ns_fw_connection >= 0,
         style: { 
           stroke: getLineColor(severity.service_switch_ns_fw_connection),
           strokeWidth: 4
         },
       },
       // Combined box connections
       {
         id: 'tor_switch_combined_box_connection',
         source: 'tor_switch',
         sourceHandle: 'bottom',
         target: 'switch_hub',
         targetHandle: 'left',
         animated: severity.tor_switch_combined_box_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.tor_switch_combined_box_connection),
           strokeWidth: 4
         },
       },
       {
         id: 'leaf_switch_combined_box_connection',
         source: 'leaf_switch',
         sourceHandle: 'bottom',
         target: 'switch_hub',
         targetHandle: 'left',
         animated: severity.leaf_switch_combined_box_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.leaf_switch_combined_box_connection),
           strokeWidth: 4
         },
       },
       {
         id: 'leaf_switch2_combined_box_connection',
         source: 'leaf_switch2',
         sourceHandle: 'bottom',
         target: 'switch_hub',
         targetHandle: 'top',
         animated: severity.leaf_switch2_combined_box_connection >= 0,
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.leaf_switch2_combined_box_connection),
           strokeWidth: 4
         },
       },
       {
         id: 'leaf_switch3_combined_box_connection',
         source: 'leaf_switch3',
         sourceHandle: 'bottom',
         target: 'switch_hub',
         targetHandle: 'right',
         animated: severity.leaf_switch3_combined_box_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.leaf_switch3_combined_box_connection),
           strokeWidth: 4
         },
       },
       // Switch hub to OCP connection
       {
         id: 'switch_hub_to_ocp_connection',
         source: 'switch_hub',
         sourceHandle: 'bottom',
         target: 'ocp',
         targetHandle: 'top',
         animated: severity.switch_hub_to_ocp_connection >= 0,
         style: { 
           stroke: getLineColor(severity.switch_hub_to_ocp_connection),
           strokeWidth: 4
         },
       },
       // OCP horizontal bus connections to all services
       {
         id: 'ocp_minio_connection',
         source: 'ocp',
         sourceHandle: 'bottom',
         target: 'minio',
         targetHandle: 'top',
         animated: severity.ocp_minio_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_minio_connection || 0),
           strokeWidth: 3
         },
       },
       {
         id: 'ocp_rabbitmq_connection',
         source: 'ocp',
         sourceHandle: 'right',
         target: 'rabbitmq',
         targetHandle: 'left',
         animated: severity.ocp_rabbitmq_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_rabbitmq_connection || 0),
           strokeWidth: 3
         },
       },
       {
        id: 'ocp_nexus_connection',
        source: 'rabbitmq',
        sourceHandle: 'right',
        target: 'nexus',
        targetHandle: 'left',
        animated: severity.ocp_nexus_connection >= 0,
        type: 'step',
        pathOptions: { 
           borderRadius: 0
        },
        style: { 
          stroke: getLineColor(severity.ocp_nexus_connection || 0),
          strokeWidth: 3
        },
      },
       {
         id: 'ocp_pdb_connection',
         source: 'ocp',
         sourceHandle: 'bottom',
         target: 'pdb',
         targetHandle: 'top',
         animated: severity.ocp_pdb_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_pdb_connection || 0),
           strokeWidth: 3
         },
       },
       {
         id: 'ocp_mongodb_connection',
         source: 'ocp',
         sourceHandle: 'bottom',
         target: 'mongodb',
         targetHandle: 'top',
         animated: severity.ocp_mongodb_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_mongodb_connection || 0),
           strokeWidth: 3
         },
       },
       {
         id: 'ocp_edb_connection',
         source: 'ocp',
         sourceHandle: 'bottom',
         target: 'edb',
         targetHandle: 'top',
         animated: severity.ocp_edb_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_edb_connection || 0),
           strokeWidth: 3
         },
       },
       {
         id: 'ocp_redis_connection',
         source: 'ocp',
         sourceHandle: 'bottom',
         target: 'redis',
         targetHandle: 'top',
         animated: severity.ocp_redis_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_redis_connection || 0),
           strokeWidth: 3
         },
       },
       {
         id: 'ocp_logging_connection',
         source: 'ocp',
         sourceHandle: 'bottom',
         target: 'logging',
         targetHandle: 'top',
         animated: severity.ocp_logging_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_logging_connection || 0),
           strokeWidth: 3
         },
       },
      // New: OCP to pg pool (attach to chip's top handle)
      {
        id: 'ocp_pg_pool_connection',
        source: 'ocp',
        sourceHandle: 'bottom',
        target: 'pg_pool',
        targetHandle: 'top',
        animated: severity.ocp_pg_pool_connection >= 0,
        type: 'step',
        pathOptions: { borderRadius: 0 },
        style: {
          stroke: getLineColor(severity.ocp_pg_pool_connection || 0),
          strokeWidth: 3
        }
      },
      // New: OCP to pg bouncer (EDB) (attach to chip's top handle)
      {
        id: 'ocp_pg_bouncer_connection',
        source: 'ocp',
        sourceHandle: 'bottom',
        target: 'pg_bouncer_edb',
        targetHandle: 'top',
        animated: severity.ocp_pg_bouncer_connection >= 0,
        type: 'step',
        pathOptions: { borderRadius: 0 },
        style: {
          stroke: getLineColor(severity.ocp_pg_bouncer_connection || 0),
          strokeWidth: 3
        }
      },
      // New: OCP to pg bouncer (PDB) (attach to chip's top handle)
      {
        id: 'ocp_pg_bouncer_pdb_connection',
        source: 'ocp',
        sourceHandle: 'bottom',
        target: 'pg_bouncer_pdb',
        targetHandle: 'top',
        animated: severity.ocp_pg_bouncer_pdb_connection >= 0,
        type: 'step',
        pathOptions: { borderRadius: 0 },
        style: {
          stroke: getLineColor(severity.ocp_pg_bouncer_pdb_connection || 0),
          strokeWidth: 3
        }
      },
       {
         id: 'ocp_surrounding_connection',
         source: 'ocp',
         sourceHandle: 'bottom',
         target: 'surrounding',
         targetHandle: 'top',
         animated: severity.ocp_surrounding_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_surrounding_connection || 0),
           strokeWidth: 3
         },
       },
       {
         id: 'ocp_surrounding2_connection',
         source: 'ocp',
         sourceHandle: 'bottom',
         target: 'surrounding2',
         targetHandle: 'top',
         animated: severity.ocp_surrounding2_connection >= 0,
         type: 'step',
         pathOptions: { 
            borderRadius: 0
         },
         style: { 
           stroke: getLineColor(severity.ocp_surrounding2_connection || 0),
           strokeWidth: 3
         },
       },
       // Connections for left-of DC LTM nodes
       { id: 'svc_minior_to_minio',
         source: 'svc_minior', 
         sourceHandle: 'right', 
         target: 'minio', 
         targetHandle: 'bottom_in',
          animated: severity.svc_minior_to_minio >= 0, 
          type: 'step',
          pathOptions: { 
            borderRadius: 0
          },
          style: { stroke: getLineColor(0), strokeWidth: 3 } },

       { id: 'svc_pyroar_to_pdb', 
        source: 'svc_pyroar', 
        sourceHandle: 'right',
         target: 'pdb',
          targetHandle: 'bottom_in',
          type: 'step',
          pathOptions: { 
            borderRadius: 0
          },
           animated: severity.svc_pyroar_to_pdb >= 0,
            style: { stroke: getLineColor(0), strokeWidth: 4 } },

       { id: 'svc_monferno_to_mongodb', 
        source: 'svc_monferno', 
        sourceHandle: 'right', 
        target: 'mongodb',
         targetHandle: 'bottom_in',
          type: 'step',
          pathOptions: { 
            borderRadius: 0
          },
          animated: severity.svc_monferno_to_mongodb >= 0, 
          style: { stroke: getLineColor(0), strokeWidth: 4 } 
       },
       { id: 'svc_qcash_edb_to_edb', 
        source: 'svc_qcash_edb', 
        sourceHandle: 'right', 
        target: 'edb', 
        targetHandle: 'bottom_in', 
        animated: severity.svc_qcash_edb_to_edb >= 0, 
        type: 'step',
        pathOptions: { 
          borderRadius: 0
        },
        style: { stroke: getLineColor(0), strokeWidth: 4 } 
       },
       { id: 'svc_regice_to_redis', 
        source: 'svc_regice', 
        sourceHandle: 'right',
         target: 'redis', 
         targetHandle: 'bottom_in', 
         animated: severity.svc_regice_to_redis >= 0, 
         type: 'step',
         pathOptions: { 
          borderRadius: 0
        },
         style: { stroke: getLineColor(0), strokeWidth: 4 } 
        },
      // New: pg pool / pg bouncer down to EDB
      {
        id: 'pg_pool_to_edb_connection',
        source: 'pg_pool',
        sourceHandle: 'bottom',
        target: 'edb',
        targetHandle: 'left',
        animated: severity.pg_pool_to_edb_connection >= 0,
        // type: 'step',
        pathOptions: { borderRadius: 0 },
        style: { stroke: getLineColor(0), strokeWidth: 3 }
      },
      {
        id: 'pg_bouncer_edb_to_edb_connection',
        source: 'pg_bouncer_edb',
        sourceHandle: 'bottom',
        target: 'edb',
        targetHandle: 'right_in',
        animated: severity.pg_bouncer_edb_to_edb_connection >= 0,
        // type: 'step',
        pathOptions: { borderRadius: 0 },
        style: { stroke: getLineColor(0), strokeWidth: 3 }
      },
      {
        id: 'pg_bouncer_pdb_to_pdb_connection',
        source: 'pg_bouncer_pdb',
        sourceHandle: 'bottom',
        target: 'pdb',
        targetHandle: 'left',
        animated: severity.pg_bouncer_pdb_to_pdb_connection >= 0,
        // type: 'step',
        pathOptions: { borderRadius: 0 },
        style: { stroke: getLineColor(0), strokeWidth: 3 }
      },
      // dc ltm to minior
      {
        id: 'dc_ltm_to_svc_minior',
        source: 'dc_ltm',
        sourceHandle: 'left',
        target: 'svc_minior',
        targetHandle: 'left',
        type: 'step',
        animated: severity.dc_ltm_to_svc_minior > 3,
        style: { 
          stroke: getLineColor(severity.dc_ltm_to_svc_minior || 4),
          strokeWidth: 6,
          strokeDasharray: '5,5'
        },
        pathOptions: { borderRadius: 0 }
      },
      // dc ltm to pyroar
      {
        id: 'dc_ltm_to_svc_pyroar',
        source: 'dc_ltm',
        sourceHandle: 'left',
        target: 'svc_pyroar',
        targetHandle: 'left',
        type: 'step',
        animated: severity.dc_ltm_to_svc_pyroar > 3,
        style: { 
          stroke: getLineColor(severity.dc_ltm_to_svc_pyroar || 4),
          strokeWidth: 4
        },
        pathOptions: { borderRadius: 0 }
      },
      // dc ltm to monferno
      {
        id: 'dc_ltm_to_svc_monferno',
        source: 'dc_ltm',
        sourceHandle: 'left',
        target: 'svc_monferno',
        targetHandle: 'left',
        type: 'step',
        animated: severity.dc_ltm_to_svc_monferno > 3,
        style: { 
          stroke: getLineColor(severity.dc_ltm_to_svc_monferno || 4),
          strokeWidth: 4
        },
        pathOptions: { borderRadius: 0 }
      },
      // dc ltm to qcash edb
      {
        id: 'dc_ltm_to_svc_qcash_edb',
        source: 'dc_ltm',
        sourceHandle: 'left',
        target: 'svc_qcash_edb',
        targetHandle: 'left',
        type: 'step',
        animated: severity.dc_ltm_to_svc_qcash_edb > 3,
        style: { 
          stroke: getLineColor(severity.dc_ltm_to_svc_qcash_edb || 4),
          strokeWidth: 4
        },
        pathOptions: { borderRadius: 0 }
      },
      // dc ltm to regice
      {
        id: 'dc_ltm_to_svc_regice',
        source: 'dc_ltm',
        sourceHandle: 'left',
        target: 'svc_regice',
        targetHandle: 'left',
        type: 'step',
        animated: severity.dc_ltm_to_svc_regice > 3,
        style: { 
          stroke: getLineColor(severity.dc_ltm_to_svc_regice || 4),
          strokeWidth: 4
        },
        pathOptions: { borderRadius: 0 }
      },
      // OCP to minior
      {
        id: 'ocp_to_svc_minior',
        source: 'ocp',
        sourceHandle: 'left',
        target: 'svc_minior',
        targetHandle: 'left',
        type: 'step',
        animated: severity.ocp_to_svc_minior >= 0,
        style: { 
          stroke: '#ff0000', // Red color for testing visibility
          strokeWidth: 6,
          strokeDasharray: '5,5'
        },
        pathOptions: { borderRadius: 0 }
      },
      // OCP to pyroar
      {
        id: 'ocp_to_svc_pyroar',
        source: 'ocp',
        sourceHandle: 'left',
        target: 'svc_pyroar',
        targetHandle: 'left',
        type: 'step',
        animated: severity.ocp_to_svc_pyroar >= 0,
        style: { 
          stroke: '#ff0000', // Red color for testing visibility
          strokeWidth: 6,
          strokeDasharray: '5,5'
        },
        pathOptions: { borderRadius: 0 }
      },
      // OCP to monferno
      {
        id: 'ocp_to_svc_monferno',
        source: 'ocp',
        sourceHandle: 'left',
        target: 'svc_monferno',
        targetHandle: 'left',
        type: 'step',
        animated: severity.ocp_to_svc_monferno >= 0,
        style: { 
          stroke: '#ff0000', // Red color for testing visibility
          strokeWidth: 6,
          strokeDasharray: '5,5'
        },
        pathOptions: { borderRadius: 0 }
      },
      // OCP to qcash edb
      {
        id: 'ocp_to_svc_qcash_edb',
        source: 'ocp',
        sourceHandle: 'left',
        target: 'svc_qcash_edb',
        targetHandle: 'left',
        type: 'step',
        animated: severity.ocp_to_svc_qcash_edb >= 0,
        style: { 
          stroke: '#ff0000', // Red color for testing visibility
          strokeWidth: 6,
          strokeDasharray: '5,5'
        },
        pathOptions: { borderRadius: 0 }
      },
      // OCP to regice
      {
        id: 'ocp_to_svc_regice',
        source: 'ocp',
        sourceHandle: 'left',
        target: 'svc_regice',
        targetHandle: 'left',
        type: 'step',
        animated: severity.ocp_to_svc_regice >= 0,
        style: { 
          stroke: '#ff0000', // Red color for testing visibility
          strokeWidth: 6,
          strokeDasharray: '5,5'
        },
        pathOptions: { borderRadius: 0 }
      }
     ], [severity])


  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  // Update nodes when severity changes
  useEffect(() => {
    setNodes(nodes => nodes.map(node => ({
      ...node,
      data: {
        ...node.data,
        severity: severity[node.data.nodeId as keyof typeof severity] ?? 0
      }
    })))
  }, [severity, setNodes])

  // Update edges when severity changes
  useEffect(() => {
    setEdges(edges => edges.map(edge => ({
      ...edge,
      animated: (severity[edge.id as keyof typeof severity] ?? 0) >= 0,
      style: { 
        stroke: getLineColor(severity[edge.id as keyof typeof severity] ?? 0),
        strokeWidth: 3
      }
    })))
  }, [severity, setEdges])

  // Handle connections
  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge(params, eds))
  }, [setEdges])

  // Node click handler
  const onNodeClick: NodeMouseHandler = useCallback((event, node) => {
    console.log('Clicked node:', node.id, node.data)
    
    // Set selected node
    setSelectedNodeId(node.id)
    
    // Handle expandable nodes
    if (node.id === 'internet_module_rgn') {
      const newExpandedId = expandedId === 'internet_module_rgn' ? null : 'internet_module_rgn'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'ocp') {
      const newExpandedId = expandedId === 'ocp' ? null : 'ocp'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'cwaf') {
      const newExpandedId = expandedId === 'cwaf' ? null : 'cwaf'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'ltm') {
      const newExpandedId = expandedId === 'ltm' ? null : 'ltm'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'gtm') {
      const newExpandedId = expandedId === 'gtm' ? null : 'gtm'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'redis') {
      const newExpandedId = expandedId === 'redis' ? null : 'redis'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'mongodb') {
      const newExpandedId = expandedId === 'mongodb' ? null : 'mongodb'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'minio') {
      const newExpandedId = expandedId === 'minio' ? null : 'minio'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'edb') {
      const newExpandedId = expandedId === 'edb' ? null : 'edb'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'pdb') {
      const newExpandedId = expandedId === 'pdb' ? null : 'pdb'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'logging') {
      const newExpandedId = expandedId === 'logging' ? null : 'logging'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'surrounding2') {
      const newExpandedId = expandedId === 'surrounding2' ? null : 'surrounding2'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'surrounding') {
      const newExpandedId = expandedId === 'surrounding' ? null : 'surrounding'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'core_switch') {
      const newExpandedId = expandedId === 'core_switch' ? null : 'core_switch'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'dmz_fw') {
      const newExpandedId = expandedId === 'dmz_fw' ? null : 'dmz_fw'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'co_fw') {
      const newExpandedId = expandedId === 'co_fw' ? null : 'co_fw'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'access_switch') {
      const newExpandedId = expandedId === 'access_switch' ? null : 'access_switch'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'tor_switch') {
      const newExpandedId = expandedId === 'tor_switch' ? null : 'tor_switch'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'fw_gajah_mada') {
      const newExpandedId = expandedId === 'fw_gajah_mada' ? null : 'fw_gajah_mada'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'service_switch') {
      const newExpandedId = expandedId === 'service_switch' ? null : 'service_switch'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'ns_fw') {
      const newExpandedId = expandedId === 'ns_fw' ? null : 'ns_fw'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'border_switch') {
      const newExpandedId = expandedId === 'border_switch' ? null : 'border_switch'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'border_switch2') {
      const newExpandedId = expandedId === 'border_switch2' ? null : 'border_switch2'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'border_switch3') {
      const newExpandedId = expandedId === 'border_switch3' ? null : 'border_switch3'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'distribution_switch') {
      const newExpandedId = expandedId === 'distribution_switch' ? null : 'distribution_switch'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'spine_switch') {
      const newExpandedId = expandedId === 'spine_switch' ? null : 'spine_switch'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'spine_switch2') {
      const newExpandedId = expandedId === 'spine_switch2' ? null : 'spine_switch2'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'spine_switch3') {
      const newExpandedId = expandedId === 'spine_switch3' ? null : 'spine_switch3'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'pg_pool') {
      const newExpandedId = expandedId === 'pg_pool' ? null : 'pg_pool'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'pg_bouncer_edb') {
      const newExpandedId = expandedId === 'pg_bouncer_edb' ? null : 'pg_bouncer_edb'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'pg_bouncer_pdb') {
      const newExpandedId = expandedId === 'pg_bouncer_pdb' ? null : 'pg_bouncer_pdb'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'dc_ltm') {
      const newExpandedId = expandedId === 'dc_ltm' ? null : 'dc_ltm'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'leaf_switch') {
      const newExpandedId = expandedId === 'leaf_switch' ? null : 'leaf_switch'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'leaf_switch2') {
      const newExpandedId = expandedId === 'leaf_switch2' ? null : 'leaf_switch2'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'leaf_switch3') {
      const newExpandedId = expandedId === 'leaf_switch3' ? null : 'leaf_switch3'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'svc_minior') {
      const newExpandedId = expandedId === 'svc_minior' ? null : 'svc_minior'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'svc_pyroar') {
      const newExpandedId = expandedId === 'svc_pyroar' ? null : 'svc_pyroar'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'svc_monferno') {
      const newExpandedId = expandedId === 'svc_monferno' ? null : 'svc_monferno'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'svc_qcash_edb') {
      const newExpandedId = expandedId === 'svc_qcash_edb' ? null : 'svc_qcash_edb'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'svc_regice') {
      const newExpandedId = expandedId === 'svc_regice' ? null : 'svc_regice'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'rabbitmq') {
      const newExpandedId = expandedId === 'rabbitmq' ? null : 'rabbitmq'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    } else if (node.id === 'nexus') {
      const newExpandedId = expandedId === 'nexus' ? null : 'nexus'
      console.log('Setting expandedId to:', newExpandedId)
      setExpandedId(newExpandedId)
    }
  }, [expandedId])

  // Zoom change handler
  const onViewportChange = useCallback((viewport: any) => {
    setZoomLevel(viewport.zoom)
  }, [])

  // Node double-click handler
  const onNodeDoubleClick: NodeMouseHandler = useCallback((event, node) => {
    console.log('Double-clicked node:', node.id, node.data)
  }, [])

  // Edge click handler
  const onEdgeClick: EdgeMouseHandler = useCallback((event, edge) => {
    console.log('Clicked edge:', edge.id)
    // Toggle expand for GTM-LTM connection line
    if (edge.id === 'internet_gtm_connection') {
      setExpandedId((prev) => (prev === 'line_internet_to_gtm' ? null : 'line_internet_to_gtm'))
    } else if (edge.id === 'ltm_dmz_fw_connection') {
      setExpandedId((prev) => (prev === 'line_ltm_to_dmz_fw' ? null : 'line_ltm_to_dmz_fw'))
    } else if (edge.id === 'dmz_fw_core_switch_connection') {
      setExpandedId((prev) => (prev === 'line_dmz_fw_to_core_switch' ? null : 'line_dmz_fw_to_core_switch'))
    } else if (edge.id === 'core_switch_backbone') {
      setExpandedId((prev) => (prev === 'line_core_switch_to_distribution_switch' ? null : 'line_core_switch_to_distribution_switch'))
    } else if (edge.id === 'distribution_switch_co_fw_connection') {
      setExpandedId((prev) => (prev === 'line_distribution_switch_to_core_firewall' ? null : 'line_distribution_switch_to_core_firewall'))
    } else if (edge.id === 'co_fw_access_switch_connection') {
      setExpandedId((prev) => (prev === 'line_core_firewall_to_access_switch' ? null : 'line_core_firewall_to_access_switch'))
    } else if (edge.id === 'access_switch_tor_connection') {
      setExpandedId((prev) => (prev === 'line_access_switch_to_tor_switch' ? null : 'line_access_switch_to_tor_switch'))
    } else if (edge.id === 'access_switch_border_switch_connection') {
      setExpandedId((prev) => (prev === 'line_access_switch_to_border_switch' ? null : 'line_access_switch_to_border_switch'))
    } else if (edge.id === 'border_switch_spine_connection') {
      setExpandedId((prev) => (prev === 'line_border_switch_to_spine_switch' ? null : 'line_border_switch_to_spine_switch'))
    } else if (edge.id === 'horizontal_bus_distribution_border2') {
      setExpandedId((prev) => (prev === 'line_core_switch_to_border_switch' ? null : 'line_core_switch_to_border_switch'))
    } else if (edge.id === 'tor_switch_combined_box_connection') {
      setExpandedId((prev) => (prev === 'line_tor_switch_to_apps' ? null : 'line_tor_switch_to_apps'))
    } else if (edge.id === 'border_switch2_fw_gajah_mada_connection') {
      setExpandedId((prev) => (prev === 'line_border_switch_to_fw_gajahmada' ? null : 'line_border_switch_to_fw_gajahmada'))
    } else if (edge.id === 'border_switch2_spine_switch2_connection') {
      setExpandedId((prev) => (prev === 'line_border_switch2_to_spine_switch2' ? null : 'line_border_switch2_to_spine_switch2'))
    } else if (edge.id === 'fw_gajah_mada_border_switch3_connection') {
      setExpandedId((prev) => (prev === 'line_fw_gajah_mada_to_border_switch3' ? null : 'line_fw_gajah_mada_to_border_switch3'))
    } else if (edge.id === 'border_switch3_spine_switch3_connection') {
      setExpandedId((prev) => (prev === 'line_border_switch3_to_spine_switch3' ? null : 'line_border_switch3_to_spine_switch3'))
    } else if (edge.id === 'spine_switch3_service_switch_connection') {
      setExpandedId((prev) => (prev === 'line_spine_switch3_to_service_switch' ? null : 'line_spine_switch3_to_service_switch'))
    } else if (edge.id === 'service_switch_ns_fw_connection') {
      setExpandedId((prev) => (prev === 'line_service_switch_to_ns_fw' ? null : 'line_service_switch_to_ns_fw'))
    } else if (edge.id === 'cwaf_internet_connection') {
      setExpandedId((prev) => (prev === 'line_cwaf_to_internet' ? null : 'line_cwaf_to_internet'))
    } else if (edge.id === 'dc_ltm_distribution_switch_connection') {
      setExpandedId((prev) => (prev === 'line_distribution_switch_to_dc_ltm' ? null : 'line_distribution_switch_to_dc_ltm'))
    } else if (edge.id === 'spine_switch2_leaf_switch2_connection') {
      setExpandedId((prev) => (prev === 'line_spine_switch2_to_leaf_switch2' ? null : 'line_spine_switch2_to_leaf_switch2'))
    } else if (edge.id === 'spine_switch_leaf_connection') {
      setExpandedId((prev) => (prev === 'line_spine_switch_to_leaf_switch' ? null : 'line_spine_switch_to_leaf_switch'))
    } else if (edge.id === 'spine_switch3_leaf_switch3_connection') {
      setExpandedId((prev) => (prev === 'line_spine_switch3_to_leaf_switch3' ? null : 'line_spine_switch3_to_leaf_switch3'))
    } else if (edge.id === 'leaf_switch_combined_box_connection') {
      setExpandedId((prev) => (prev === 'line_leaf_switch_to_apps' ? null : 'line_leaf_switch_to_apps'))
    } else if (edge.id === 'leaf_switch2_combined_box_connection') {
      setExpandedId((prev) => (prev === 'line_leaf_switch2_to_apps' ? null : 'line_leaf_switch2_to_apps'))
    } else if (edge.id === 'leaf_switch3_combined_box_connection') {
      setExpandedId((prev) => (prev === 'line_leaf_switch3_to_apps' ? null : 'line_leaf_switch3_to_apps'))
    } else if (edge.id === 'switch_hub_to_ocp_connection') {
      setExpandedId((prev) => (prev === 'line_switch_hub_to_ocp' ? null : 'line_switch_hub_to_ocp'))
    }
  }, [])

  // Time filter handlers
  const handleChangeTimeRange = (time: string) => {
    setSelectedRange(time);
    // Save to localStorage to persist across refreshes
    if (typeof window !== 'undefined') {
      localStorage.setItem('qcash-flow-selected-range', time);
    }
  };

  const handleRefreshNow = async () => {
    await refreshData();
  };

  const handleToggleAutoRefresh = () => {
    setAutoRefresh(!autoRefresh);
  };

  const handleRefreshIntervalChange = (interval: string) => {
    const intervalMs = refreshIntervals[interval];
    setRefreshInterval(intervalMs);
    setShowAutoRefreshDropdown(false);
  };

  const getCurrentIntervalLabel = () => {
    const currentInterval = refreshInterval;
    for (const [label, ms] of Object.entries(refreshIntervals)) {
      if (ms === currentInterval) {
        return label;
      }
    }
    return '30 seconds';
  };

  const refreshData = useCallback(async () => {
    // Refresh data based on current time range
    const { startTime, endTime } = handleStartEnd(selectedRange);
    const start = new Date(startTime);
    const end = new Date(endTime);
    
    console.log(`Auto refresh using time range: ${selectedRange} (${startTime} to ${endTime})`);
    
    // Start both requests concurrently
    setLoadingFlow(true);
    setLoadingAlerts(true);
    setFlowError(null);

    const flowPromise = (async () => {
      try {
        const items = await fetchQcashFlowTree(config.apiBase, start, end);
        const updates = buildSeverityFromApi(items);
        setSeverity((prev) => ({ ...prev, ...updates }));
      } catch (err) {
        setFlowError(err instanceof Error ? err.message : 'Failed to fetch flow tree');
      } finally {
        setLoadingFlow(false);
      }
    })();

    const alertsPromise = (async () => {
      try {
        const response: any = await fetchLatestAlertsQcash(config.apiBase, start, end);
        if (Array.isArray(response)) {
          setLatestAlerts(response);
        } else if (response?.data && Array.isArray(response.data)) {
          setLatestAlerts(response.data);
        } else {
          setLatestAlerts([]);
        }
      } catch (error) {
        console.error('Error loading latest alerts:', error);
        setLatestAlerts([]);
      } finally {
        setLoadingAlerts(false);
      }
    })();

    // Wait for both to settle (run in parallel)
    await Promise.allSettled([flowPromise, alertsPromise]);
  }, [selectedRange]);

  // Fixed auto-refresh every 30s (no UI)
  const handleAutoRefreshChange = (_auto: boolean, _interval: number) => {
    setAutoRefresh(true);
    setRefreshInterval(30000);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showAutoRefreshDropdown) {
        const target = event.target as Element;
        const dropdownElement = document.querySelector('[data-auto-refresh-dropdown]');
        
        // Check if click is outside the dropdown
        if (dropdownElement && !dropdownElement.contains(target)) {
          setShowAutoRefreshDropdown(false);
        }
      }
    };

    if (showAutoRefreshDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showAutoRefreshDropdown]);

  // useEffect to handle auto-refresh based on user settings
  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    if (autoRefresh && refreshInterval) {
      intervalId = setInterval(() => {
        refreshData();
      }, refreshInterval);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [autoRefresh, refreshInterval, refreshData]);

  // // Update time range when selectedRange changes
  // useEffect(() => {
  //   const { startTime, endTime } = handleStartEnd(selectedRange);
  //   setLastTimeRange({ startTime, endTime });
  // }, [selectedRange]);

  // Initial data load and refresh when time range changes
  useEffect(() => {
    refreshData();
  }, [selectedRange]);

  // Recompute separator position based on CWAF and Internet Module nodes
  useEffect(() => {
    const computeSeparator = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cwafEl = canvas.querySelector('[data-id="cwaf"]') as HTMLElement | null;
      const internetEl = canvas.querySelector('[data-id="internet_module_rgn"]') as HTMLElement | null;
      if (!cwafEl || !internetEl) return;
      const canvasRect = canvas.getBoundingClientRect();
      const cwafRect = cwafEl.getBoundingClientRect();
      const internetRect = internetEl.getBoundingClientRect();
      // place separator midway between bottom of CWAF and top of Internet Module
      const topA = cwafRect.bottom - canvasRect.top;
      const topB = internetRect.top - canvasRect.top;
      const mid = topA + (topB - topA) * 0.5;
      setSeparatorY(mid);
    };
    // delay to allow layout stabilization
    const t = setTimeout(computeSeparator, 100);
    window.addEventListener('resize', computeSeparator);
    const interval = setInterval(computeSeparator, 300);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
      window.removeEventListener('resize', computeSeparator);
    };
  }, [nodes, edges, zoomLevel])

  // Recompute vertical separators between MongoDB–EDB and Redis–Logging
  useEffect(() => {
    const computeVerticalSeparators = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const canvasRect = canvas.getBoundingClientRect();

      // MongoDB – EDB
      const mongoEl = canvas.querySelector('[data-id="mongodb"]') as HTMLElement | null;
      const edbEl = canvas.querySelector('[data-id="edb"]') as HTMLElement | null;
      if (mongoEl && edbEl) {
        const mongoRect = mongoEl.getBoundingClientRect();
        const edbRect = edbEl.getBoundingClientRect();
        const leftA = mongoRect.right - canvasRect.left;
        const leftB = edbRect.left - canvasRect.left;
        const midX = leftA + (leftB - leftA) * 0.5;
        setSeparatorXMongoEdb(midX);
      } else {
        setSeparatorXMongoEdb(null);
      }

      // Redis – Logging
      const redisEl = canvas.querySelector('[data-id="redis"]') as HTMLElement | null;
      const loggingEl = canvas.querySelector('[data-id="logging"]') as HTMLElement | null;
      if (redisEl && loggingEl) {
        const redisRect = redisEl.getBoundingClientRect();
        const loggingRect = loggingEl.getBoundingClientRect();
        const leftC = redisRect.right - canvasRect.left;
        const leftD = loggingRect.left - canvasRect.left;
        const midX2 = leftC + (leftD - leftC) * 0.5;
        setSeparatorXRedisLogging(midX2);
      } else {
        setSeparatorXRedisLogging(null);
      }
    };

    const t = setTimeout(computeVerticalSeparators, 100);
    window.addEventListener('resize', computeVerticalSeparators);
    const interval = setInterval(computeVerticalSeparators, 300);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
      window.removeEventListener('resize', computeVerticalSeparators);
    };
  }, [nodes, edges, zoomLevel])

  // Handle expandable panel positioning for internet_module_rgn and ocp
  useEffect(() => {
    console.log('useEffect triggered, expandedId:', expandedId)
    
    if (expandedId !== 'internet_module_rgn' && expandedId !== 'ocp' && expandedId !== 'cwaf' && expandedId !== 'ltm' && expandedId !== 'gtm' && expandedId !== 'redis' && expandedId !== 'mongodb' && expandedId !== 'minio' && expandedId !== 'edb' && expandedId !== 'pdb' && expandedId !== 'logging' && expandedId !== 'surrounding2' && expandedId !== 'surrounding' && expandedId !== 'core_switch' && expandedId !== 'dmz_fw' && expandedId !== 'co_fw' && expandedId !== 'access_switch' && expandedId !== 'tor_switch' && expandedId !== 'fw_gajah_mada' && expandedId !== 'service_switch' && expandedId !== 'ns_fw' && expandedId !== 'border_switch' && expandedId !== 'border_switch2' && expandedId !== 'border_switch3' && expandedId !== 'distribution_switch' && expandedId !== 'spine_switch' && expandedId !== 'spine_switch2' && expandedId !== 'spine_switch3' && expandedId !== 'pg_pool' && expandedId !== 'pg_bouncer_edb' && expandedId !== 'pg_bouncer_pdb' && expandedId !== 'dc_ltm' && expandedId !== 'leaf_switch' && expandedId !== 'leaf_switch2' && expandedId !== 'leaf_switch3' && expandedId !== 'svc_minior' && expandedId !== 'svc_pyroar' && expandedId !== 'svc_monferno' && expandedId !== 'svc_qcash_edb' && expandedId !== 'svc_regice' && expandedId !== 'line_internet_to_gtm' && expandedId !== 'line_ltm_to_dmz_fw' && expandedId !== 'line_dmz_fw_to_core_switch' && expandedId !== 'line_core_switch_to_distribution_switch' && expandedId !== 'line_distribution_switch_to_core_firewall' && expandedId !== 'line_core_firewall_to_access_switch' && expandedId !== 'line_access_switch_to_tor_switch' && expandedId !== 'line_access_switch_to_border_switch' && expandedId !== 'line_border_switch_to_spine_switch' && expandedId !== 'line_core_switch_to_border_switch' && expandedId !== 'line_tor_switch_to_apps' && expandedId !== 'line_border_switch_to_fw_gajahmada' && expandedId !== 'line_border_switch2_to_spine_switch2' && expandedId !== 'line_fw_gajah_mada_to_border_switch3' && expandedId !== 'line_border_switch3_to_spine_switch3' && expandedId !== 'line_spine_switch3_to_service_switch' && expandedId !== 'line_service_switch_to_ns_fw' && expandedId !== 'line_cwaf_to_internet' && expandedId !== 'line_distribution_switch_to_dc_ltm' && expandedId !== 'line_spine_switch_to_leaf_switch' && expandedId !== 'line_spine_switch2_to_leaf_switch2' && expandedId !== 'line_spine_switch3_to_leaf_switch3' && expandedId !== 'line_leaf_switch_to_apps' && expandedId !== 'line_leaf_switch2_to_apps' && expandedId !== 'line_leaf_switch3_to_apps' && expandedId !== 'rabbitmq' && expandedId !== 'nexus') { 
      console.log('Not expandable node, clearing state')
      setExpandPos(null); 
      setInternetItems([]);
      setInternetError(null);
      setInternetLoading(false);
      setOcpItems([]);
      setOcpError(null);
      setOcpLoading(false);
      setInternetGtmItems([]);
      setInternetGtmError(null);
      setInternetGtmLoading(false);
      setLtmDmzItems([]);
      setLtmDmzError(null);
      setLtmDmzLoading(false);
      setDmzCoreItems([]);
      setDmzCoreError(null);
      setDmzCoreLoading(false);
      setCoreDistItems([]);
      setCoreDistError(null);
      setCoreDistLoading(false);
      setDistCofwItems([]);
      setDistCofwError(null);
      setDistCofwLoading(false);
      setCofwAccessItems([]);
      setCofwAccessError(null);
      setCofwAccessLoading(false);
      setAccessTorItems([]);
      setAccessTorError(null);
      setAccessTorLoading(false);
      setAccessBorderItems([]);
      setAccessBorderError(null);
      setAccessBorderLoading(false);
      setBorderSpineItems([]);
      setBorderSpineError(null);
      setBorderSpineLoading(false);
      setLtmItems([]);
      setLtmError(null);
      setLtmLoading(false);
      setGtmItems([]);
      setGtmError(null);
      setGtmLoading(false);
      setRedisItems([]);
      setRedisError(null);
      setRedisLoading(false);
      setMongoItems([]);
      setMongoError(null);
      setMongoLoading(false);
      setMinioItems([]);
      setMinioError(null);
      setMinioLoading(false);
      setEdbItems([]);
      setEdbError(null);
      setEdbLoading(false);
      setPdbItems([]);
      setPdbError(null);
      setPdbLoading(false);
      setLoggingItems([]);
      setLoggingError(null);
      setLoggingLoading(false);
      setSurrounding2Items([]);
      setSurrounding2Error(null);
      setSurrounding2Loading(false);
      setSurroundingItems([]);
      setSurroundingError(null);
      setSurroundingLoading(false);
      setCoreItems([]);
      setCoreError(null);
      setCoreLoading(false);
      setDmzItems([]);
      setDmzError(null);
      setDmzLoading(false);
      setCofwItems([]);
      setCofwError(null);
      setCofwLoading(false);
      setAccessItems([]);
      setAccessError(null);
      setAccessLoading(false);
      setTorItems([]);
      setTorError(null);
      setTorLoading(false);
      setGajahItems([]);
      setGajahError(null);
      setGajahLoading(false);
      setSvcSwitchItems([]);
      setSvcSwitchError(null);
      setSvcSwitchLoading(false);
      setNsfwItems([]);
      setNsfwError(null);
      setNsfwLoading(false);
      setBorderItems([]);
      setBorderError(null);
      setBorderLoading(false);
      setDistItems([]);
      setDistError(null);
      setDistLoading(false);
      setSpineItems([]);
      setSpineError(null);
      setSpineLoading(false);
      setPgPoolItems([]);
      setPgPoolError(null);
      setPgPoolLoading(false);
      setPgBouncerEdbItems([]);
      setPgBouncerEdbError(null);
      setPgBouncerEdbLoading(false);
      setPgBouncerPdbItems([]);
      setPgBouncerPdbError(null);
      setPgBouncerPdbLoading(false);
      setDcLtmItems([]);
      setDcLtmError(null);
      setDcLtmLoading(false);
      setLeafSwitchItems([]);
      setLeafSwitchError(null);
      setLeafSwitchLoading(false);
      setLeafSwitch2Items([]);
      setLeafSwitch2Error(null);
      setLeafSwitch2Loading(false);
      setLeafSwitch3Items([]);
      setLeafSwitch3Error(null);
      setLeafSwitch3Loading(false);
      setSvcMiniorItems([]);
      setSvcMiniorError(null);
      setSvcMiniorLoading(false);
      setSvcPyroarItems([]);
      setSvcPyroarError(null);
      setSvcPyroarLoading(false);
      setSvcMonfernoItems([]);
      setSvcMonfernoError(null);
      setSvcMonfernoLoading(false);
      setSvcQcashEdbItems([]);
      setSvcQcashEdbError(null);
      setSvcQcashEdbLoading(false);
      setSvcRegiceItems([]);
      setSvcRegiceError(null);
      setSvcRegiceLoading(false);
      setRabbitmqItems([]);
      setRabbitmqError(null);
      setRabbitmqLoading(false);
      setNexusItems([]);
      setNexusError(null);
      setNexusLoading(false);
      return; 
    }
    
    console.log('Setting up expand panel for', expandedId)
    
    const computeExpandPos = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        console.log('Canvas not found')
        return;
      }
      
      // Get the position of the selected node
      // Since we're using ReactFlow, we need to get the node position from the flow
      const nodeElement = canvas.querySelector(`[data-id="${expandedId}"]`) as HTMLElement;
      if (!nodeElement) {
        console.log('Node element not found for', expandedId)
        return;
      }
      
      console.log('Found node element:', nodeElement)
      
      const canvasRect = canvas.getBoundingClientRect();
      const nodeRect = nodeElement.getBoundingClientRect();
      
      const margin = 16;
      const panelWidth = 400; // Default panel width
      const panelHeight = 400; // Default panel height
      
      // Position panel to the right of the node
      const desiredLeft = nodeRect.right - canvasRect.left + margin;
      const desiredTop = nodeRect.top - canvasRect.top - 8;
      
      // Constrain position within canvas bounds
      const maxLeft = canvas.clientWidth - panelWidth - margin;
      const maxTop = canvas.clientHeight - panelHeight - margin;
      const left = Math.max(margin, Math.min(desiredLeft, maxLeft));
      const top = Math.max(margin, Math.min(desiredTop, maxTop));
      
      console.log('Setting expand position:', { top, left })
      setExpandPos({ top, left });
    };
    
    // Use setTimeout to ensure DOM is ready
    setTimeout(() => {
      computeExpandPos();
    }, 100);
    
    // Recalculate position on window resize
    const handleResize = () => computeExpandPos();
    window.addEventListener('resize', handleResize);
    
    // Recalculate position periodically to handle node movement
    const interval = setInterval(computeExpandPos, 300);
    
    // Load detail data based on expanded node
    const { startTime, endTime } = handleStartEnd(selectedRange);
    const start = new Date(startTime);
    const end = new Date(endTime);
    
    if (expandedId === 'internet_module_rgn') {
      setInternetLoading(true); 
      setInternetError(null);
      
      console.log('Fetching internet module detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'internet_module', start, end)
        .then((response) => {
          console.log('Internet module detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          console.log('Data structure check:', data?.map((item: any) => ({
            node_name: item.node_name,
            interface_name: item.interface_name,
            severity: item.severity,
            type: item.type
          })))
          setInternetItems(data)
          setInternetDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching internet module detail:', err)
          setInternetError(err instanceof Error ? err.message : 'Failed to load internet module detail')
        })
        .finally(() => setInternetLoading(false));
    } else if (expandedId === 'ocp') {
      setOcpLoading(true); 
      setOcpError(null);
      
      console.log('Fetching OCP detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'ocp', start, end)
        .then((response) => {
          console.log('OCP detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setOcpItems(data)
          setOcpDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching OCP detail:', err)
          setOcpError(err instanceof Error ? err.message : 'Failed to load OCP detail')
        })
        .finally(() => setOcpLoading(false));
    } else if ((expandedId as string) === 'cwaf') {
      setCwafLoading(true);
      setCwafError(null);
      
      console.log('Fetching CWAF detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'cwaf', start, end)
        .then((response) => {
          console.log('CWAF detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setCwafItems(data)
          setCwafDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching CWAF detail:', err)
          setCwafError(err instanceof Error ? err.message : 'Failed to load CWAF detail')
        })
        .finally(() => setCwafLoading(false));
    } else if (expandedId === 'ltm') {
      setLtmLoading(true); 
      setLtmError(null);
      
      console.log('Fetching LTM detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'ltm', start, end)
        .then((response) => {
          console.log('LTM detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setLtmItems(data)
          setLtmDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching LTM detail:', err)
          setLtmError(err instanceof Error ? err.message : 'Failed to load LTM detail')
        })
        .finally(() => setLtmLoading(false));
    } else if (expandedId === 'gtm') {
      setGtmLoading(true); 
      setGtmError(null);
      
      console.log('Fetching GTM detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'gtm', start, end)
        .then((response) => {
          console.log('GTM detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setGtmItems(data)
          setGtmDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching GTM detail:', err)
          setGtmError(err instanceof Error ? err.message : 'Failed to load GTM detail')
        })
        .finally(() => setGtmLoading(false));
    } else if (expandedId === 'redis') {
      setRedisLoading(true);
      setRedisError(null);
      
      console.log('Fetching Redis detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'redis', start, end)
        .then((response) => {
          console.log('Redis detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setRedisItems(data)
          setRedisDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Redis detail:', err)
          setRedisError(err instanceof Error ? err.message : 'Failed to load Redis detail')
        })
        .finally(() => setRedisLoading(false));
    } else if (expandedId === 'mongodb') {
      setMongoLoading(true);
      setMongoError(null);
      
      console.log('Fetching MongoDB detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'mongodb', start, end)
        .then((response) => {
          console.log('MongoDB detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setMongoItems(data)
          setMongoDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching MongoDB detail:', err)
          setMongoError(err instanceof Error ? err.message : 'Failed to load MongoDB detail')
        })
        .finally(() => setMongoLoading(false));
    } else if (expandedId === 'minio') {
      setMinioLoading(true);
      setMinioError(null);
      
      console.log('Fetching Minio detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'minio', start, end)
        .then((response) => {
          console.log('Minio detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setMinioItems(data)
          setMinioDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Minio detail:', err)
          setMinioError(err instanceof Error ? err.message : 'Failed to load Minio detail')
        })
        .finally(() => setMinioLoading(false));
    } else if (expandedId === 'edb') {
      setEdbLoading(true);
      setEdbError(null);
      
      console.log('Fetching EDB detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'edb', start, end)
        .then((response) => {
          console.log('EDB detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setEdbItems(data)
          setEdbDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching EDB detail:', err)
          setEdbError(err instanceof Error ? err.message : 'Failed to load EDB detail')
        })
        .finally(() => setEdbLoading(false));
    } else if (expandedId === 'pdb') {
      setPdbLoading(true);
      setPdbError(null);
      
      console.log('Fetching PDB detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'pdb', start, end)
        .then((response) => {
          console.log('PDB detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setPdbItems(data)
          setPdbDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching PDB detail:', err)
          setPdbError(err instanceof Error ? err.message : 'Failed to load PDB detail')
        })
        .finally(() => setPdbLoading(false));
    } else if (expandedId === 'logging') {
      setLoggingLoading(true);
      setLoggingError(null);
      
      console.log('Fetching Logging detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'logging', start, end)
        .then((response) => {
          console.log('Logging detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setLoggingItems(data)
          setLoggingDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Logging detail:', err)
          setLoggingError(err instanceof Error ? err.message : 'Failed to load Logging detail')
        })
        .finally(() => setLoggingLoading(false));
    } else if (expandedId === 'surrounding2') {
      setSurrounding2Loading(true);
      setSurrounding2Error(null);
      
      console.log('Fetching Surrounding2 detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'surrounding', start, end)
        .then((response) => {
          console.log('Surrounding2 detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSurrounding2Items(data)
          setSurrounding2Detail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Surrounding2 detail:', err)
          setSurrounding2Error(err instanceof Error ? err.message : 'Failed to load Surrounding2 detail')
        })
        .finally(() => setSurrounding2Loading(false));
    } else if (expandedId === 'surrounding') {
      setSurroundingLoading(true);
      setSurroundingError(null);
      
      console.log('Fetching Surrounding detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'surrounding_2', start, end)
        .then((response) => {
          console.log('Surrounding detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSurroundingItems(data)
          setSurroundingDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Surrounding detail:', err)
          setSurroundingError(err instanceof Error ? err.message : 'Failed to load Surrounding detail')
        })
        .finally(() => setSurroundingLoading(false));
    } else if (expandedId === 'core_switch') {
      setCoreLoading(true);
      setCoreError(null);
      
      console.log('Fetching Core Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'core_switch', start, end)
        .then((response) => {
          console.log('Core switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setCoreItems(data)
          setCoreDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching core switch detail:', err)
          setCoreError(err instanceof Error ? err.message : 'Failed to load core switch detail')
        })
        .finally(() => setCoreLoading(false));
    } else if (expandedId === 'dmz_fw') {
      setDmzLoading(true);
      setDmzError(null);
      
      console.log('Fetching DMZ FW detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'dmz_fw', start, end)
        .then((response) => {
          console.log('DMZ FW detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setDmzItems(data)
          setDmzDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching DMZ FW detail:', err)
          setDmzError(err instanceof Error ? err.message : 'Failed to load DMZ FW detail')
        })
        .finally(() => setDmzLoading(false));
    } else if (expandedId === 'co_fw') {
      setCofwLoading(true);
      setCofwError(null);

      console.log('Fetching CO FW detail data...')
      // component_name is core_firewall
      fetchQcashFlowTreeDetail(config.apiBase, 'core_firewall', start, end)
        .then((response) => {
          console.log('CO FW detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setCofwItems(data)
          setCofwDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching CO FW detail:', err)
          setCofwError(err instanceof Error ? err.message : 'Failed to load CO FW detail')
        })
        .finally(() => setCofwLoading(false));
    } else if (expandedId === 'access_switch') {
      setAccessLoading(true);
      setAccessError(null);

      console.log('Fetching Access Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'access_switch', start, end)
        .then((response) => {
          console.log('Access Switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setAccessItems(data)
          setAccessDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Access Switch detail:', err)
          setAccessError(err instanceof Error ? err.message : 'Failed to load Access Switch detail')
        })
        .finally(() => setAccessLoading(false));
    } else if (expandedId === 'tor_switch') {
      setTorLoading(true);
      setTorError(null);

      console.log('Fetching ToR Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'tor_switch', start, end)
        .then((response) => {
          console.log('ToR Switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setTorItems(data)
          setTorDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching ToR Switch detail:', err)
          setTorError(err instanceof Error ? err.message : 'Failed to load ToR Switch detail')
        })
        .finally(() => setTorLoading(false));
    } else if (expandedId === 'fw_gajah_mada') {
      setGajahLoading(true);
      setGajahError(null);

      console.log('Fetching FW Gajah Mada detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'fw_gajahmada', start, end)
        .then((response) => {
          console.log('FW Gajah Mada detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setGajahItems(data)
          setGajahDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching FW Gajah Mada detail:', err)
          setGajahError(err instanceof Error ? err.message : 'Failed to load FW Gajah Mada detail')
        })
        .finally(() => setGajahLoading(false));
    } else if (expandedId === 'service_switch') {
      setSvcSwitchLoading(true);
      setSvcSwitchError(null);

      console.log('Fetching Service Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'service_switch', start, end)
        .then((response) => {
          console.log('Service Switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSvcSwitchItems(data)
          setSvcSwitchDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Service Switch detail:', err)
          setSvcSwitchError(err instanceof Error ? err.message : 'Failed to load Service Switch detail')
        })
        .finally(() => setSvcSwitchLoading(false));
    } else if (expandedId === 'ns_fw') {
      setNsfwLoading(true);
      setNsfwError(null);

      console.log('Fetching NS FW (Non SSLO) detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'fw_non_sslo', start, end)
        .then((response) => {
          console.log('NS FW detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setNsfwItems(data)
          setNsfwDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching NS FW detail:', err)
          setNsfwError(err instanceof Error ? err.message : 'Failed to load NS FW detail')
        })
        .finally(() => setNsfwLoading(false));
    } else if (expandedId === 'border_switch' || expandedId === 'border_switch2' || expandedId === 'border_switch3') {
      setBorderLoading(true);
      setBorderError(null);

      console.log('Fetching Border Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'border_switch', start, end)
        .then((response) => {
          console.log('Border Switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setBorderItems(data)
          setBorderDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Border Switch detail:', err)
          setBorderError(err instanceof Error ? err.message : 'Failed to load Border Switch detail')
        })
        .finally(() => setBorderLoading(false));
    } else if (expandedId === 'distribution_switch') {
      setDistLoading(true);
      setDistError(null);
      
      console.log('Fetching Distribution Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'distribution_switch', start, end)
        .then((response) => {
          console.log('Distribution switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setDistItems(data)
          setDistDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching distribution switch detail:', err)
          setDistError(err instanceof Error ? err.message : 'Failed to load distribution switch detail')
        })
        .finally(() => setDistLoading(false));
    } else if (expandedId === 'spine_switch') {
      setSpineLoading(true);
      setSpineError(null);

      console.log('Fetching Spine Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'spine_switch', start, end)
        .then((response) => {
          console.log('Spine switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSpineItems(data)
          setSpineDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching spine switch detail:', err)
          setSpineError(err instanceof Error ? err.message : 'Failed to load spine switch detail')
        })
        .finally(() => setSpineLoading(false));
    } else if (expandedId === 'spine_switch2' || expandedId === 'spine_switch3') {
      setSpineLoading(true);
      setSpineError(null);

      console.log('Fetching Spine Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'spine_switch', start, end)
        .then((response) => {
          console.log('Spine switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSpineItems(data)
          setSpineDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching spine switch detail:', err)
          setSpineError(err instanceof Error ? err.message : 'Failed to load spine switch detail')
        })
        .finally(() => setSpineLoading(false));
    } else if (expandedId === 'pg_pool') {
      setPgPoolLoading(true);
      setPgPoolError(null);

      console.log('Fetching PG Pool detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'pg_pool', start, end)
        .then((response) => {
          console.log('PG Pool detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setPgPoolItems(data)
          setPgPoolDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching PG Pool detail:', err)
          setPgPoolError(err instanceof Error ? err.message : 'Failed to load PG Pool detail')
        })
        .finally(() => setPgPoolLoading(false));
    } else if (expandedId === 'pg_bouncer_edb') {
      setPgBouncerEdbLoading(true);
      setPgBouncerEdbError(null);

      console.log('Fetching PG Bouncer (EDB) detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'pg_bouncer', start, end)
        .then((response) => {
          console.log('PG Bouncer (EDB) detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setPgBouncerEdbItems(data)
          setPgBouncerEdbDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching PG Bouncer (EDB) detail:', err)
          setPgBouncerEdbError(err instanceof Error ? err.message : 'Failed to load PG Bouncer (EDB) detail')
        })
        .finally(() => setPgBouncerEdbLoading(false));
    } else if (expandedId === 'pg_bouncer_pdb') {
      setPgBouncerPdbLoading(true);
      setPgBouncerPdbError(null);

      console.log('Fetching PG Bouncer (PDB) detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'pg_bouncer_pdb', start, end)
        .then((response) => {
          console.log('PG Bouncer (PDB) detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setPgBouncerPdbItems(data)
          setPgBouncerPdbDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching PG Bouncer (PDB) detail:', err)
          setPgBouncerPdbError(err instanceof Error ? err.message : 'Failed to load PG Bouncer (PDB) detail')
        })
        .finally(() => setPgBouncerPdbLoading(false));
    } else if (expandedId === 'dc_ltm') {
      setDcLtmLoading(true);
      setDcLtmError(null);

      console.log('Fetching DC LTM detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'dc_ltm', start, end)
        .then((response) => {
          console.log('DC LTM detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setDcLtmItems(data)
          setDcLtmDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching DC LTM detail:', err)
          setDcLtmError(err instanceof Error ? err.message : 'Failed to load DC LTM detail')
        })
        .finally(() => setDcLtmLoading(false));
    } else if (expandedId === 'leaf_switch') {
      setLeafSwitchLoading(true);
      setLeafSwitchError(null);

      console.log('Fetching Leaf Switch detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'leaf_1', start, end)
        .then((response) => {
          console.log('Leaf Switch detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setLeafSwitchItems(data)
          setLeafSwitchDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Leaf Switch detail:', err)
          setLeafSwitchError(err instanceof Error ? err.message : 'Failed to load Leaf Switch detail')
        })
        .finally(() => setLeafSwitchLoading(false));
    } else if (expandedId === 'leaf_switch2') {
      setLeafSwitch2Loading(true);
      setLeafSwitch2Error(null);

      console.log('Fetching Leaf Switch2 detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'leaf_2', start, end)
        .then((response) => {
          console.log('Leaf Switch2 detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setLeafSwitch2Items(data)
          setLeafSwitch2Detail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Leaf Switch2 detail:', err)
          setLeafSwitch2Error(err instanceof Error ? err.message : 'Failed to load Leaf Switch2 detail')
        })
        .finally(() => setLeafSwitch2Loading(false));
    } else if (expandedId === 'leaf_switch3') {
      setLeafSwitch3Loading(true);
      setLeafSwitch3Error(null);

      console.log('Fetching Leaf Switch3 detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'leaf_3', start, end)
        .then((response) => {
          console.log('Leaf Switch3 detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setLeafSwitch3Items(data)
          setLeafSwitch3Detail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Leaf Switch3 detail:', err)
          setLeafSwitch3Error(err instanceof Error ? err.message : 'Failed to load Leaf Switch3 detail')
        })
        .finally(() => setLeafSwitch3Loading(false));
    } else if (expandedId === 'svc_minior') {
      setSvcMiniorLoading(true);
      setSvcMiniorError(null);

      console.log('Fetching SVC Minior detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'dns_minior', start, end)
        .then((response) => {
          console.log('SVC Minior detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSvcMiniorItems(data)
          setSvcMiniorDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching SVC Minior detail:', err)
          setSvcMiniorError(err instanceof Error ? err.message : 'Failed to load SVC Minior detail')
        })
        .finally(() => setSvcMiniorLoading(false));
    } else if (expandedId === 'svc_pyroar') {
      setSvcPyroarLoading(true);
      setSvcPyroarError(null);

      console.log('Fetching SVC Pyroar detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'dns_pyroar', start, end)
        .then((response) => {
          console.log('SVC Pyroar detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSvcPyroarItems(data)
          setSvcPyroarDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching SVC Pyroar detail:', err)
          setSvcPyroarError(err instanceof Error ? err.message : 'Failed to load SVC Pyroar detail')
        })
        .finally(() => setSvcPyroarLoading(false));
    } else if (expandedId === 'svc_monferno') {
      setSvcMonfernoLoading(true);
      setSvcMonfernoError(null);

      console.log('Fetching SVC Monferno detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'dns_monferno', start, end)
        .then((response) => {
          console.log('SVC Monferno detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSvcMonfernoItems(data)
          setSvcMonfernoDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching SVC Monferno detail:', err)
          setSvcMonfernoError(err instanceof Error ? err.message : 'Failed to load SVC Monferno detail')
        })
        .finally(() => setSvcMonfernoLoading(false));
    } else if (expandedId === 'svc_qcash_edb') {
      setSvcQcashEdbLoading(true);
      setSvcQcashEdbError(null);

      console.log('Fetching SVC QCash EDB detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'dns_qcash_edb', start, end)
        .then((response) => {
          console.log('SVC QCash EDB detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSvcQcashEdbItems(data)
          setSvcQcashEdbDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching SVC QCash EDB detail:', err)
          setSvcQcashEdbError(err instanceof Error ? err.message : 'Failed to load SVC QCash EDB detail')
        })
        .finally(() => setSvcQcashEdbLoading(false));
    } else if (expandedId === 'svc_regice') {
      setSvcRegiceLoading(true);
      setSvcRegiceError(null);

      console.log('Fetching SVC Regice detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'dns_regice', start, end)
        .then((response) => {
          console.log('SVC Regice detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setSvcRegiceItems(data)
          setSvcRegiceDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching SVC Regice detail:', err)
          setSvcRegiceError(err instanceof Error ? err.message : 'Failed to load SVC Regice detail')
        })
        .finally(() => setSvcRegiceLoading(false));
    } else if (expandedId === 'line_internet_to_gtm') {
      setInternetGtmLoading(true);
      setInternetGtmError(null);

      console.log('Fetching Internet ↔ GTM line detail data...')
      // Backend expects component_name line_internet_to_gtm
      fetchQcashFlowTreeDetail(config.apiBase, 'line_internet_to_gtm', start, end)
        .then((response) => {
          console.log('Internet ↔ GTM line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setInternetGtmItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Internet ↔ GTM line detail:', err)
          setInternetGtmError(err instanceof Error ? err.message : 'Failed to load Internet-GTM line detail')
        })
        .finally(() => setInternetGtmLoading(false));
    } else if (expandedId === 'line_ltm_to_dmz_fw') {
      setLtmDmzLoading(true);
      setLtmDmzError(null);

      console.log('Fetching LTM ↔ DMZ FW line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_ltm_to_dmz_fw', start, end)
        .then((response) => {
          console.log('LTM ↔ DMZ FW line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setLtmDmzItems(data)
        })
        .catch((err) => {
          console.error('Error fetching LTM ↔ DMZ FW line detail:', err)
          setLtmDmzError(err instanceof Error ? err.message : 'Failed to load LTM-DMZ line detail')
        })
        .finally(() => setLtmDmzLoading(false));
    } else if (expandedId === 'line_dmz_fw_to_core_switch') {
      setDmzCoreLoading(true);
      setDmzCoreError(null);

      console.log('Fetching DMZ FW ↔ Core Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_dmz_fw_to_core_switch', start, end)
        .then((response) => {
          console.log('DMZ FW ↔ Core Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setDmzCoreItems(data)
        })
        .catch((err) => {
          console.error('Error fetching DMZ FW ↔ Core Switch line detail:', err)
          setDmzCoreError(err instanceof Error ? err.message : 'Failed to load DMZ-Core line detail')
        })
        .finally(() => setDmzCoreLoading(false));
    } else if (expandedId === 'line_core_switch_to_distribution_switch') {
      setCoreDistLoading(true);
      setCoreDistError(null);

      console.log('Fetching Core Switch ↔ Distribution Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_core_switch_to_distribution_switch', start, end)
        .then((response) => {
          console.log('Core Switch ↔ Distribution Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setCoreDistItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Core ↔ Distribution line detail:', err)
          setCoreDistError(err instanceof Error ? err.message : 'Failed to load Core-Dist line detail')
        })
        .finally(() => setCoreDistLoading(false));
    } else if (expandedId === 'line_distribution_switch_to_core_firewall') {
      setDistCofwLoading(true);
      setDistCofwError(null);

      console.log('Fetching Distribution Switch ↔ Core Firewall line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_distribution_switch_to_core_firewall', start, end)
        .then((response) => {
          console.log('Distribution Switch ↔ Core Firewall line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setDistCofwItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Dist ↔ Core FW line detail:', err)
          setDistCofwError(err instanceof Error ? err.message : 'Failed to load Dist-CoreFW line detail')
        })
        .finally(() => setDistCofwLoading(false));
    } else if (expandedId === 'line_core_firewall_to_access_switch') {
      setCofwAccessLoading(true);
      setCofwAccessError(null);

      console.log('Fetching Core Firewall ↔ Access Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_core_firewall_to_access_switch', start, end)
        .then((response) => {
          console.log('Core Firewall ↔ Access Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setCofwAccessItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Core FW ↔ Access line detail:', err)
          setCofwAccessError(err instanceof Error ? err.message : 'Failed to load CoreFW-Access line detail')
        })
        .finally(() => setCofwAccessLoading(false));
    } else if (expandedId === 'line_access_switch_to_tor_switch') {
      setAccessTorLoading(true);
      setAccessTorError(null);

      console.log('Fetching Access Switch ↔ TOR Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_access_switch_to_tor_switch', start, end)
        .then((response) => {
          console.log('Access Switch ↔ TOR Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setAccessTorItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Access ↔ TOR line detail:', err)
          setAccessTorError(err instanceof Error ? err.message : 'Failed to load Access-TOR line detail')
        })
        .finally(() => setAccessTorLoading(false));
    } else if (expandedId === 'line_access_switch_to_border_switch') {
      setAccessBorderLoading(true);
      setAccessBorderError(null);

      console.log('Fetching Access Switch ↔ Border Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_access_switch_to_border_switch', start, end)
        .then((response) => {
          console.log('Access Switch ↔ Border Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setAccessBorderItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Access ↔ Border line detail:', err)
          setAccessBorderError(err instanceof Error ? err.message : 'Failed to load Access-Border line detail')
        })
        .finally(() => setAccessBorderLoading(false));
    } else if (expandedId === 'line_border_switch_to_spine_switch') {
      setBorderSpineLoading(true);
      setBorderSpineError(null);

      console.log('Fetching Border Switch ↔ Spine Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_border_switch_to_spine_switch', start, end)
        .then((response) => {
          console.log('Border Switch ↔ Spine Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setBorderSpineItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Border ↔ Spine line detail:', err)
          setBorderSpineError(err instanceof Error ? err.message : 'Failed to load Border-Spine line detail')
        })
        .finally(() => setBorderSpineLoading(false));
    } else if (expandedId === 'line_core_switch_to_border_switch') {
      setCoreBorderLoading(true);
      setCoreBorderError(null);

      console.log('Fetching Core Switch ↔ Border Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_core_switch_to_border_switch', start, end)
        .then((response) => {
          console.log('Core Switch ↔ Border Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setCoreBorderItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Core ↔ Border line detail:', err)
          setCoreBorderError(err instanceof Error ? err.message : 'Failed to load Core-Border line detail')
        })
        .finally(() => setCoreBorderLoading(false));
    } else if (expandedId === 'line_tor_switch_to_apps') {
      setTorAppsLoading(true);
      setTorAppsError(null);

      console.log('Fetching TOR Switch ↔ Apps line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_tor_switch_to_apps', start, end)
        .then((response) => {
          console.log('TOR Switch ↔ Apps line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setTorAppsItems(data)
        })
        .catch((err) => {
          console.error('Error fetching TOR ↔ Apps line detail:', err)
          setTorAppsError(err instanceof Error ? err.message : 'Failed to load TOR-Apps line detail')
        })
        .finally(() => setTorAppsLoading(false));
    } else if (expandedId === 'line_border_switch_to_fw_gajahmada') {
      setBorderFwLoading(true);
      setBorderFwError(null);

      console.log('Fetching Border Switch ↔ FW Gajah Mada line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_border_switch_to_fw_gajahmada', start, end)
        .then((response) => {
          console.log('Border Switch ↔ FW Gajah Mada line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setBorderFwItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Border ↔ FW Gajah Mada line detail:', err)
          setBorderFwError(err instanceof Error ? err.message : 'Failed to load Border-FW Gajah Mada line detail')
        })
        .finally(() => setBorderFwLoading(false));
    } else if (expandedId === 'line_border_switch2_to_spine_switch2') {
      setBorderSpine2Loading(true);
      setBorderSpine2Error(null);

      console.log('Fetching Border Switch2 ↔ Spine Switch2 line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_border_switch_to_spine_switch', start, end)
        .then((response) => {
          console.log('Border Switch2 ↔ Spine Switch2 line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setBorderSpine2Items(data)
        })
        .catch((err) => {
          console.error('Error fetching Border Switch2 ↔ Spine Switch2 line detail:', err)
          setBorderSpine2Error(err instanceof Error ? err.message : 'Failed to load Border Switch2-Spine Switch2 line detail')
        })
        .finally(() => setBorderSpine2Loading(false));
    } else if (expandedId === 'line_fw_gajah_mada_to_border_switch3') {
      setFwBorder3Loading(true);
      setFwBorder3Error(null);

      console.log('Fetching FW Gajah Mada ↔ Border Switch3 line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_core_switch_to_border_switch', start, end)
        .then((response) => {
          console.log('FW Gajah Mada ↔ Border Switch3 line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setFwBorder3Items(data)
        })
        .catch((err) => {
          console.error('Error fetching FW Gajah Mada ↔ Border Switch3 line detail:', err)
          setFwBorder3Error(err instanceof Error ? err.message : 'Failed to load FW Gajah Mada-Border Switch3 line detail')
        })
        .finally(() => setFwBorder3Loading(false));
    } else if (expandedId === 'line_border_switch3_to_spine_switch3') {
      setBorder3Spine3Loading(true);
      setBorder3Spine3Error(null);

      console.log('Fetching Border Switch3 ↔ Spine Switch3 line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_border_switch_to_spine_switch', start, end)
        .then((response) => {
          console.log('Border Switch3 ↔ Spine Switch3 line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setBorder3Spine3Items(data)
        })
        .catch((err) => {
          console.error('Error fetching Border Switch3 ↔ Spine Switch3 line detail:', err)
          setBorder3Spine3Error(err instanceof Error ? err.message : 'Failed to load Border Switch3-Spine Switch3 line detail')
        })
        .finally(() => setBorder3Spine3Loading(false));
    } else if (expandedId === 'line_spine_switch3_to_service_switch') {
      setSpine3ServiceLoading(true);
      setSpine3ServiceError(null);

      console.log('Fetching Spine Switch3 ↔ Service Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_spine_switch_to_service_switch', start, end)
        .then((response) => {
          console.log('Spine Switch3 ↔ Service Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setSpine3ServiceItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Spine Switch3 ↔ Service Switch line detail:', err)
          setSpine3ServiceError(err instanceof Error ? err.message : 'Failed to load Spine Switch3-Service Switch line detail')
        })
        .finally(() => setSpine3ServiceLoading(false));
    } else if (expandedId === 'line_service_switch_to_ns_fw') {
      setServiceNsFwLoading(true);
      setServiceNsFwError(null);

      console.log('Fetching Service Switch ↔ NS FW line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_service_switch_to_fw_non_sslo', start, end)
        .then((response) => {
          console.log('Service Switch ↔ NS FW line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setServiceNsFwItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Service Switch ↔ NS FW line detail:', err)
          setServiceNsFwError(err instanceof Error ? err.message : 'Failed to load Service Switch-NS FW line detail')
        })
        .finally(() => setServiceNsFwLoading(false));
    } else if (expandedId === 'line_cwaf_to_internet') {
      setCwafInternetLoading(true);
      setCwafInternetError(null);

      console.log('Fetching CWAF ↔ Internet Module RGN line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_cwaf_to_internet', start, end)
        .then((response) => {
          console.log('CWAF ↔ Internet Module RGN line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setCwafInternetItems(data)
        })
        .catch((err) => {
          console.error('Error fetching CWAF ↔ Internet Module RGN line detail:', err)
          setCwafInternetError(err instanceof Error ? err.message : 'Failed to load CWAF-Internet Module RGN line detail')
        })
        .finally(() => setCwafInternetLoading(false));
    } else if (expandedId === 'line_distribution_switch_to_dc_ltm') {
      setDcLtmDistLoading(true);
      setDcLtmDistError(null);

      console.log('Fetching Distribution Switch ↔ DC LTM line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_distribution_switch_to_dc_ltm', start, end)
        .then((response) => {
          console.log('Distribution Switch ↔ DC LTM line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setDcLtmDistItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Distribution Switch ↔ DC LTM line detail:', err)
          setDcLtmDistError(err instanceof Error ? err.message : 'Failed to load Distribution Switch-DC LTM line detail')
        })
        .finally(() => setDcLtmDistLoading(false));
    } else if (expandedId === 'line_spine_switch2_to_leaf_switch2') {
      setSpine2Leaf2Loading(true);
      setSpine2Leaf2Error(null);

      console.log('Fetching Spine Switch2 ↔ Leaf Switch2 line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_spine_switch_to_leaf_switch_2', start, end)
        .then((response) => {
          console.log('Spine Switch2 ↔ Leaf Switch2 line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setSpine2Leaf2Items(data)
        })
        .catch((err) => {
          console.error('Error fetching Spine Switch2 ↔ Leaf Switch2 line detail:', err)
          setSpine2Leaf2Error(err instanceof Error ? err.message : 'Failed to load Spine Switch2-Leaf Switch2 line detail')
        })
        .finally(() => setSpine2Leaf2Loading(false));
    } else if (expandedId === 'line_spine_switch_to_leaf_switch') {
      setSpineLeafLoading(true);
      setSpineLeafError(null);

      console.log('Fetching Spine Switch ↔ Leaf Switch line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_spine_switch_to_leaf_switch_1', start, end)
        .then((response) => {
          console.log('Spine Switch ↔ Leaf Switch line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setSpineLeafItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Spine Switch ↔ Leaf Switch line detail:', err)
          setSpineLeafError(err instanceof Error ? err.message : 'Failed to load Spine Switch-Leaf Switch line detail')
        })
        .finally(() => setSpineLeafLoading(false));
    } else if (expandedId === 'line_spine_switch3_to_leaf_switch3') {
      setSpine3Leaf3Loading(true);
      setSpine3Leaf3Error(null);

      console.log('Fetching Spine Switch3 ↔ Leaf Switch3 line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_spine_switch_to_leaf_switch_3', start, end)
        .then((response) => {
          console.log('Spine Switch3 ↔ Leaf Switch3 line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setSpine3Leaf3Items(data)
        })
        .catch((err) => {
          console.error('Error fetching Spine Switch3 ↔ Leaf Switch3 line detail:', err)
          setSpine3Leaf3Error(err instanceof Error ? err.message : 'Failed to load Spine Switch3-Leaf Switch3 line detail')
        })
        .finally(() => setSpine3Leaf3Loading(false));
    } else if (expandedId === 'line_leaf_switch_to_apps') {
      setLeafCombinedLoading(true);
      setLeafCombinedError(null);

      console.log('Fetching Leaf Switch ↔ Combined Box line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_leaf_switch_1_to_apps', start, end)
        .then((response) => {
          console.log('Leaf Switch ↔ Combined Box line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setLeafCombinedItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Leaf Switch ↔ Combined Box line detail:', err)
          setLeafCombinedError(err instanceof Error ? err.message : 'Failed to load Leaf Switch-Combined Box line detail')
        })
        .finally(() => setLeafCombinedLoading(false));
    } else if (expandedId === 'line_leaf_switch2_to_apps') {
      setLeaf2CombinedLoading(true);
      setLeaf2CombinedError(null);

      console.log('Fetching Leaf Switch2 ↔ Combined Box line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_leaf_switch_2_to_apps', start, end)
        .then((response) => {
          console.log('Leaf Switch2 ↔ Combined Box line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setLeaf2CombinedItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Leaf Switch2 ↔ Combined Box line detail:', err)
          setLeaf2CombinedError(err instanceof Error ? err.message : 'Failed to load Leaf Switch2-Combined Box line detail')
        })
        .finally(() => setLeaf2CombinedLoading(false));
    } else if (expandedId === 'line_leaf_switch3_to_apps') {
      setLeaf3CombinedLoading(true);
      setLeaf3CombinedError(null);

      console.log('Fetching Leaf Switch3 ↔ Combined Box line detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'line_leaf_switch_3_to_apps', start, end)
        .then((response) => {
          console.log('Leaf Switch3 ↔ Combined Box line detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          setLeaf3CombinedItems(data)
        })
        .catch((err) => {
          console.error('Error fetching Leaf Switch3 ↔ Combined Box line detail:', err)
          setLeaf3CombinedError(err instanceof Error ? err.message : 'Failed to load Leaf Switch3-Combined Box line detail')
        })
        .finally(() => setLeaf3CombinedLoading(false));
    } else if (expandedId === 'rabbitmq') {
      setRabbitmqLoading(true);
      setRabbitmqError(null);

      console.log('Fetching RabbitMQ detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'rabbitmq', start, end)
        .then((response) => {
          console.log('RabbitMQ detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setRabbitmqItems(data)
          setRabbitmqDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching RabbitMQ detail:', err)
          setRabbitmqError(err instanceof Error ? err.message : 'Failed to load RabbitMQ detail')
        })
        .finally(() => setRabbitmqLoading(false));
    } else if (expandedId === 'nexus') {
      setNexusLoading(true);
      setNexusError(null);

      console.log('Fetching Nexus detail data...')
      fetchQcashFlowTreeDetail(config.apiBase, 'nexus', start, end)
        .then((response) => {
          console.log('Nexus detail data received:', response)
          // Handle nested data structure: { data: [...] } or { data: { data: [...] } }
          const top = response?.data ?? response
          const data = Array.isArray(top) ? top : (Array.isArray(top?.data) ? top.data : [])
          const detail = response?.detail
          setNexusItems(data)
          setNexusDetail(detail)
        })
        .catch((err) => {
          console.error('Error fetching Nexus detail:', err)
          setNexusError(err instanceof Error ? err.message : 'Failed to load Nexus detail')
        })
        .finally(() => setNexusLoading(false));
    }
    return () => {
      window.removeEventListener('resize', handleResize);
      clearInterval(interval);
    };
  }, [expandedId, selectedRange]);

  return (
    <div className="qc-layout">
      {/* Time Filter Controls */}
      <div className="flex gap-3 items-center justify-between qc-controls">
        <div className="flex gap-4 items-center">
          <DropdownTime
            timeRanges={defaultTimeRanges}
            onRangeChange={(e) => handleChangeTimeRange(e)}
            selectedRange={selectedRange}
            useFixedPosition
          />
          <div className="relative" data-auto-refresh-dropdown>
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
              <div className="absolute top-full left-0 mt-1 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50" data-auto-refresh-dropdown>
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
          <div className="text-slate-300 text-xs sm:text-sm ">
            Real-time monitoring of QCash applications with trends update every 30 seconds to show system performance changes.
          </div>
        </div>
      </div>
      
      <div className="qc-canvas-reactflow" ref={canvasRef}>
        <ReactFlowProvider>
          <div 
             className={`reactflow-container ${expandedId === 'internet_module_rgn' || expandedId === 'ocp' || expandedId === 'cwaf' || expandedId === 'ltm' || expandedId === 'gtm' || expandedId === 'redis' || expandedId === 'mongodb' || expandedId === 'minio' || expandedId === 'edb' || expandedId === 'pdb' || expandedId === 'logging' || expandedId === 'surrounding2' || expandedId === 'surrounding' || expandedId === 'core_switch' || expandedId === 'dmz_fw' || expandedId === 'co_fw' || expandedId === 'access_switch' || expandedId === 'tor_switch' || expandedId === 'fw_gajah_mada' || expandedId === 'service_switch' || expandedId === 'ns_fw' || expandedId === 'border_switch' || expandedId === 'border_switch2' || expandedId === 'border_switch3' || expandedId === 'distribution_switch' || expandedId === 'spine_switch' || expandedId === 'spine_switch2' || expandedId === 'spine_switch3' || expandedId === 'pg_pool' || expandedId === 'pg_bouncer_edb' || expandedId === 'pg_bouncer_pdb' || expandedId === 'dc_ltm' || expandedId === 'leaf_switch' || expandedId === 'leaf_switch2' || expandedId === 'leaf_switch3' || expandedId === 'svc_minior' || expandedId === 'svc_pyroar' || expandedId === 'svc_monferno' || expandedId === 'svc_qcash_edb' || expandedId === 'svc_regice' || expandedId === 'line_internet_to_gtm' || expandedId === 'line_ltm_to_dmz_fw' || expandedId === 'line_dmz_fw_to_core_switch' || expandedId === 'line_core_switch_to_distribution_switch' || expandedId === 'line_distribution_switch_to_core_firewall' || expandedId === 'line_core_firewall_to_access_switch' || expandedId === 'line_access_switch_to_tor_switch' || expandedId === 'line_access_switch_to_border_switch' || expandedId === 'line_border_switch_to_spine_switch' || expandedId === 'line_core_switch_to_border_switch' || expandedId === 'line_tor_switch_to_apps' || expandedId === 'line_border_switch_to_fw_gajahmada' || expandedId === 'line_border_switch2_to_spine_switch2' || expandedId === 'line_fw_gajah_mada_to_border_switch3' || expandedId === 'line_border_switch3_to_spine_switch3' || expandedId === 'line_spine_switch3_to_service_switch' || expandedId === 'line_service_switch_to_ns_fw' || expandedId === 'line_cwaf_to_internet' || expandedId === 'rabbitmq' || expandedId === 'nexus' ? 'reactflow-blurred' : ''}` }
            style={{ position: 'relative' }}
          >
            <FlowTreeLoadingOverlay isLoading={loadingFlow} />
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              nodeTypes={nodeTypes}
              onNodeClick={onNodeClick}
              onNodeDoubleClick={onNodeDoubleClick}
              onEdgeClick={onEdgeClick}
              onViewportChange={onViewportChange}
              fitView
              fitViewOptions={{
                padding: 0.2,
                includeHiddenNodes: false
              }}
              panOnDrag={true}
              panOnScroll={true}
              zoomOnScroll={true}
              zoomOnPinch={true}
              zoomOnDoubleClick={true}
              nodesDraggable={false}
              nodesConnectable={true}
              elementsSelectable={true}
            >
            <MiniMap 
              position="top-left"
              zoomable
              pannable
              className="react-flow-minimap"
            />
            <Controls 
              className="react-flow-controls"
              showInteractive={true}
            />
            <Background 
              variant={BackgroundVariant.Dots} 
              gap={20} 
              size={1}
              className="react-flow-background"
            />
          </ReactFlow>
          </div>
        </ReactFlowProvider>
        
        {/* Dashed separator line between CWAF and Internet Module RGN */}
        {/* {separatorY !== null && (
          <div
            className="qc-separator-line"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: separatorY,
              height: 0,
              borderTop: '2px dashed rgba(148, 163, 184, 0.4)',
              pointerEvents: 'none',
            }}
          />
        )} */}

        {/* Node expand panels */}
        <NodePanel
          expandedId={expandedId}
          onClose={() => {
            setExpandedId(null)
            setSelectedNodeId(null)
          }}
          // Loading states
          internetLoading={internetLoading}
          ocpLoading={ocpLoading}
          cwafLoading={cwafLoading}
          ltmLoading={ltmLoading}
          gtmLoading={gtmLoading}
          redisLoading={redisLoading}
          mongoLoading={mongoLoading}
          minioLoading={minioLoading}
          edbLoading={edbLoading}
          pdbLoading={pdbLoading}
          loggingLoading={loggingLoading}
          surrounding2Loading={surrounding2Loading}
          surroundingLoading={surroundingLoading}
          coreLoading={coreLoading}
          dmzLoading={dmzLoading}
          cofwLoading={cofwLoading}
          distLoading={distLoading}
          spineLoading={spineLoading}
          borderLoading={borderLoading}
          pgPoolLoading={pgPoolLoading}
          pgBouncerEdbLoading={pgBouncerEdbLoading}
          pgBouncerPdbLoading={pgBouncerPdbLoading}
          dcLtmLoading={dcLtmLoading}
          leafSwitchLoading={leafSwitchLoading}
          leafSwitch2Loading={leafSwitch2Loading}
          leafSwitch3Loading={leafSwitch3Loading}
          svcMiniorLoading={svcMiniorLoading}
          svcPyroarLoading={svcPyroarLoading}
          svcMonfernoLoading={svcMonfernoLoading}
          svcQcashEdbLoading={svcQcashEdbLoading}
          svcRegiceLoading={svcRegiceLoading}
          accessLoading={accessLoading}
          torLoading={torLoading}
          gajahLoading={gajahLoading}
          svcSwitchLoading={svcSwitchLoading}
          nsfwLoading={nsfwLoading}
          rabbitmqLoading={rabbitmqLoading}
          nexusLoading={nexusLoading}
          // Error states
          internetError={internetError}
          ocpError={ocpError}
          cwafError={cwafError}
          ltmError={ltmError}
          gtmError={gtmError}
          redisError={redisError}
          mongoError={mongoError}
          minioError={minioError}
          edbError={edbError}
          pdbError={pdbError}
          loggingError={loggingError}
          surrounding2Error={surrounding2Error}
          surroundingError={surroundingError}
          coreError={coreError}
          dmzError={dmzError}
          cofwError={cofwError}
          distError={distError}
          spineError={spineError}
          borderError={borderError}
          pgPoolError={pgPoolError}
          pgBouncerEdbError={pgBouncerEdbError}
          pgBouncerPdbError={pgBouncerPdbError}
          dcLtmError={dcLtmError}
          leafSwitchError={leafSwitchError}
          leafSwitch2Error={leafSwitch2Error}
          leafSwitch3Error={leafSwitch3Error}
          svcMiniorError={svcMiniorError}
          svcPyroarError={svcPyroarError}
          svcMonfernoError={svcMonfernoError}
          svcQcashEdbError={svcQcashEdbError}
          svcRegiceError={svcRegiceError}
          accessError={accessError}
          torError={torError}
          gajahError={gajahError}
          svcSwitchError={svcSwitchError}
          nsfwError={nsfwError}
          rabbitmqError={rabbitmqError}
          nexusError={nexusError}
          // Data states
          internetItems={internetItems}
          ocpItems={ocpItems}
          cwafItems={cwafItems}
          ltmItems={ltmItems}
          gtmItems={gtmItems}
          redisItems={redisItems}
          mongoItems={mongoItems}
          minioItems={minioItems}
          edbItems={edbItems}
          pdbItems={pdbItems}
          loggingItems={loggingItems}
          surrounding2Items={surrounding2Items}
          surroundingItems={surroundingItems}
          coreItems={coreItems}
          dmzItems={dmzItems}
          cofwItems={cofwItems}
          distItems={distItems}
          spineItems={spineItems}
          borderItems={borderItems}
          pgPoolItems={pgPoolItems}
          pgBouncerEdbItems={pgBouncerEdbItems}
          pgBouncerPdbItems={pgBouncerPdbItems}
          dcLtmItems={dcLtmItems}
          leafSwitchItems={leafSwitchItems}
          leafSwitch2Items={leafSwitch2Items}
          leafSwitch3Items={leafSwitch3Items}
          svcMiniorItems={svcMiniorItems}
          svcPyroarItems={svcPyroarItems}
          svcMonfernoItems={svcMonfernoItems}
          svcQcashEdbItems={svcQcashEdbItems}
          svcRegiceItems={svcRegiceItems}
          accessItems={accessItems}
          torItems={torItems}
          gajahItems={gajahItems}
          svcSwitchItems={svcSwitchItems}
          nsfwItems={nsfwItems}
          rabbitmqItems={rabbitmqItems}
          nexusItems={nexusItems}
          // Detail enable/disable states
          internetDetail={internetDetail}
          ocpDetail={ocpDetail}
          cwafDetail={cwafDetail}
          ltmDetail={ltmDetail}
          gtmDetail={gtmDetail}
          redisDetail={redisDetail}
          mongoDetail={mongoDetail}
          minioDetail={minioDetail}
          edbDetail={edbDetail}
          pdbDetail={pdbDetail}
          loggingDetail={loggingDetail}
          surrounding2Detail={surrounding2Detail}
          surroundingDetail={surroundingDetail}
          coreDetail={coreDetail}
          dmzDetail={dmzDetail}
          cofwDetail={cofwDetail}
          distDetail={distDetail}
          spineDetail={spineDetail}
          borderDetail={borderDetail}
          pgPoolDetail={pgPoolDetail}
          pgBouncerEdbDetail={pgBouncerEdbDetail}
          pgBouncerPdbDetail={pgBouncerPdbDetail}
          dcLtmDetail={dcLtmDetail}
          leafSwitchDetail={leafSwitchDetail}
          leafSwitch2Detail={leafSwitch2Detail}
          leafSwitch3Detail={leafSwitch3Detail}
          svcMiniorDetail={svcMiniorDetail}
          svcPyroarDetail={svcPyroarDetail}
          svcMonfernoDetail={svcMonfernoDetail}
          svcQcashEdbDetail={svcQcashEdbDetail}
          svcRegiceDetail={svcRegiceDetail}
          accessDetail={accessDetail}
          torDetail={torDetail}
          gajahDetail={gajahDetail}
          svcSwitchDetail={svcSwitchDetail}
          nsfwDetail={nsfwDetail}
          rabbitmqDetail={rabbitmqDetail}
          nexusDetail={nexusDetail}
        />

        {/* Expandable panel for GTM↔LTM line - positioned inside canvas */}
        {expandedId === 'line_internet_to_gtm' && (
          <LinePanel 
            items={internetGtmItems}
            loading={internetGtmLoading}
            error={internetGtmError}
            primaryField={'node_name'}
            secondaryField={'interface_name'}
            title="Internet ↔ GTM "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for LTM↔DMZ FW line */}
        {expandedId === 'line_ltm_to_dmz_fw' && (
          <LinePanel 
            items={ltmDmzItems}
            loading={ltmDmzLoading}
            error={ltmDmzError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="LTM ↔ DMZ FW "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for DMZ FW↔Core Switch line */}
        {expandedId === 'line_dmz_fw_to_core_switch' && (
          <LinePanel 
            items={dmzCoreItems}
            loading={dmzCoreLoading}
            error={dmzCoreError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="DMZ FW ↔ Core Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Core Switch↔Distribution Switch line */}
        {expandedId === 'line_core_switch_to_distribution_switch' && (
          <LinePanel 
            items={coreDistItems}
            loading={coreDistLoading}
            error={coreDistError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Core Switch ↔ Distribution Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Distribution Switch↔Core Firewall line */}
        {expandedId === 'line_distribution_switch_to_core_firewall' && (
          <LinePanel 
            items={distCofwItems}
            loading={distCofwLoading}
            error={distCofwError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Distribution Switch ↔ Core Firewall "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Core Firewall↔Access Switch line */}
        {expandedId === 'line_core_firewall_to_access_switch' && (
          <LinePanel 
            items={cofwAccessItems}
            loading={cofwAccessLoading}
            error={cofwAccessError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Core Firewall ↔ Access Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Access Switch↔TOR Switch line */}
        {expandedId === 'line_access_switch_to_tor_switch' && (
          <LinePanel 
            items={accessTorItems}
            loading={accessTorLoading}
            error={accessTorError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Access Switch ↔ TOR Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Access Switch↔Border Switch line */}
        {expandedId === 'line_access_switch_to_border_switch' && (
          <LinePanel 
            items={accessBorderItems}
            loading={accessBorderLoading}
            error={accessBorderError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Access Switch ↔ Border Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Border Switch↔Spine Switch line */}
        {expandedId === 'line_border_switch_to_spine_switch' && (
          <LinePanel 
            items={borderSpineItems}
            loading={borderSpineLoading}
            error={borderSpineError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Border Switch ↔ Spine Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Core Switch↔Border Switch line */}
        {expandedId === 'line_core_switch_to_border_switch' && (
          <LinePanel 
            items={coreBorderItems}
            loading={coreBorderLoading}
            error={coreBorderError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Core Switch ↔ Border Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for TOR Switch↔Apps line */}
        {expandedId === 'line_tor_switch_to_apps' && (
          <LinePanel 
            items={torAppsItems}
            loading={torAppsLoading}
            error={torAppsError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="TOR Switch ↔ Apps "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Border Switch↔FW Gajah Mada line */}
        {expandedId === 'line_border_switch_to_fw_gajahmada' && (
          <LinePanel 
            items={borderFwItems}
            loading={borderFwLoading}
            error={borderFwError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Border Switch ↔ FW Gajah Mada "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Border Switch2↔Spine Switch2 line */}
        {expandedId === 'line_border_switch2_to_spine_switch2' && (
          <LinePanel 
            items={borderSpine2Items}
            loading={borderSpine2Loading}
            error={borderSpine2Error}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Border Switch ↔ Spine Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for FW Gajah Mada↔Border Switch3 line */}
        {expandedId === 'line_fw_gajah_mada_to_border_switch3' && (
          <LinePanel 
            items={fwBorder3Items}
            loading={fwBorder3Loading}
            error={fwBorder3Error}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Core Switch ↔ Border Switch "
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Border Switch3↔Spine Switch3 line */}
        {expandedId === 'line_border_switch3_to_spine_switch3' && (
          <LinePanel 
            items={border3Spine3Items}
            loading={border3Spine3Loading}
            error={border3Spine3Error}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Border Switch ↔ Spine Switch"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Spine Switch3↔Service Switch line */}
        {expandedId === 'line_spine_switch3_to_service_switch' && (
          <LinePanel 
            items={spine3ServiceItems}
            loading={spine3ServiceLoading}
            error={spine3ServiceError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Spine Switch ↔ Service Switch"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Service Switch↔NS FW line */}
        {expandedId === 'line_service_switch_to_ns_fw' && (
          <LinePanel 
            items={serviceNsFwItems}
            loading={serviceNsFwLoading}
            error={serviceNsFwError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Service Switch ↔ NS FW"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for CWAF↔Internet Module RGN line */}
        {expandedId === 'line_cwaf_to_internet' && (
          <LinePanel 
            items={cwafInternetItems}
            loading={cwafInternetLoading}
            error={cwafInternetError}
            primaryField={'title'}
            tertiaryField={'metric_name' as any}
            title="CWAF ↔ Internet Module RGN"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Distribution Switch↔DC LTM line */}
        {expandedId === 'line_distribution_switch_to_dc_ltm' && (
          <LinePanel 
            items={dcLtmDistItems}
            loading={dcLtmDistLoading}
            error={dcLtmDistError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Distribution Switch ↔ DC LTM"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Spine Switch2↔Leaf Switch2 line */}
        {expandedId === 'line_spine_switch2_to_leaf_switch2' && (
          <LinePanel 
            items={spine2Leaf2Items}
            loading={spine2Leaf2Loading}
            error={spine2Leaf2Error}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Spine Switch ↔ Leaf Switch"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Spine Switch↔Leaf Switch line */}
        {expandedId === 'line_spine_switch_to_leaf_switch' && (
          <LinePanel 
            items={spineLeafItems}
            loading={spineLeafLoading}
            error={spineLeafError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Spine Switch ↔ Leaf Switch"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Spine Switch3↔Leaf Switch3 line */}
        {expandedId === 'line_spine_switch3_to_leaf_switch3' && (
          <LinePanel 
            items={spine3Leaf3Items}
            loading={spine3Leaf3Loading}
            error={spine3Leaf3Error}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Spine Switch ↔ Leaf Switch"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Leaf Switch↔Combined Box line */}
        {expandedId === 'line_leaf_switch_to_apps' && (
          <LinePanel 
            items={leafCombinedItems}
            loading={leafCombinedLoading}
            error={leafCombinedError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Leaf Switch ↔ OCP"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Leaf Switch2↔Combined Box line */}
        {expandedId === 'line_leaf_switch2_to_apps' && (
          <LinePanel 
            items={leaf2CombinedItems}
            loading={leaf2CombinedLoading}
            error={leaf2CombinedError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Leaf Switch ↔ OCP"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}

        {/* Expandable panel for Leaf Switch3↔Combined Box line */}
        {expandedId === 'line_leaf_switch3_to_apps' && (
          <LinePanel 
            items={leaf3CombinedItems}
            loading={leaf3CombinedLoading}
            error={leaf3CombinedError}
            primaryField={'node_name'}
            tertiaryField={'interface_name' as any}
            title="Leaf Switch ↔ OCP"
            onClose={() => {
              setExpandedId(null)
              setSelectedNodeId(null)
            }}
          />
        )}


      </div>
      
      <ProblemBreakdownPanel 
        items={problemItems as any}
        useLatestAlerts={latestAlerts.length > 0}
        // loading={loadingAlerts}
      />
    </div>
  )
}

