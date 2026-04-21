"use client"

// import React from "react";
import React, { useState, useCallback, useRef, useMemo, useEffect } from "react";
import Link from "next/link";
import "./main-page.css";
import { config } from "@/config";
import { fetchQcashFlowTree, fetchQcashFlowTreeDetail, pickSeverity, fetchLatestAlertsQcash, convertSeverityToNumber } from "@/helper";
import ProblemBreakdownPanel from "./ProblemBreakdownPanel";

const nodes = [
  { id: "domain", label: "bricams.bri.co.id",  icon: "/assets/dashboard/overview/logo-qlola2.png" },
  { id: "cwaf", label: "CWAF Imperva",  icon: "/assets/dashboard/overview/node-icon-waf.svg" },
  { id: "qcash_internet_module", label: "Internet Module RGN",  icon: "/assets/dashboard/overview/internet.png" },
  { id: "gtm", label: "GTM",  icon: "/assets/dashboard/overview/node-icon-network.svg",
    children: [
      { id: "dz-pool-3", label: "vs_addons_cms_all", ip: "103.63.99.27" },
      { id: "dz-pool-2", label: "pool_addons_cms_all", ip: "172.18.207.104" },
    ]
  },
  { id: "ltm", label: "LTM",  icon: "/assets/dashboard/overview/node-icon-network.svg"},
  { id: "dmz_fw", label: "DMZ FW",  icon: "/assets/dashboard/overview/FW.svg"},
  { id: "core_switch", label: "Core Switch",  icon: "/assets/dashboard/overview/Core-switch.svg"},
  { id: "dc_ltm", label: "DC LTM",  icon: "/assets/dashboard/overview/node-icon-network.svg"},
  { id: "distribution_switch", label: "Distribution Switch",  icon: "/assets/dashboard/overview/node-icon-network.svg"},
  { id: "border_switch_2", label: "Border Switch 2",  icon: "/assets/dashboard/overview/test.png"},
  { id: "fw_gajah_mada", label: "FW Gajah Mada",  icon: "/assets/dashboard/overview/FW.svg"},
  { id: "border_switch_3", label: "Border Switch 3",  icon: "/assets/dashboard/overview/test.png"},
  { id: "spine_switch_3", label: "Spine Switch 3",  icon: "/assets/dashboard/overview/spine-switch.svg"},
  { id: "leaf_switch_3", label: "Leaf Switch 3",  icon: "/assets/dashboard/overview/border-switch.png"},
  { id: "service_switch", label: "Service Switch",  icon: "/assets/dashboard/overview/border-switch.png"},
  { id: "ns_fw", label: "NS FW (Non SSLO)",  icon: "/assets/dashboard/overview/FW.svg"},
  { id: "co_fw", label: "CO FW",  icon: "/assets/dashboard/overview/FW.svg"},
  { id: "access_switch", label: "Access Switch",  icon: "/assets/dashboard/overview/access-switch.svg"},
  { id: "border_switch", label: "Border Switch",  icon: "/assets/dashboard/overview/test.png"},
  { id: "spine_switch_2", label: "Spine Switch 2",  icon: "/assets/dashboard/overview/spine-switch.svg"},
  { id: "leaf_switch_2", label: "Leaf Switch 2",  icon: "/assets/dashboard/overview/border-switch.png"},
  { id: "spine_switch", label: "Spine Switch",  icon: "/assets/dashboard/overview/spine-switch.svg"},
  { id: "leaf_switch", label: "Leaf Switch",  icon: "/assets/dashboard/overview/border-switch.png"},
  { id: "tor_switch", label: "TOR Switch",  icon: "/assets/dashboard/overview/border-switch.png"}
];

type Node = typeof nodes[number];
const FlowNode = React.forwardRef<HTMLDivElement, { 
  node: Node; 
  onClick?: () => void; 
  sev?: number;
  variant?: 'default' | 'box';
}>(
  ({ node, onClick, sev, variant = 'default' }, ref) => {
    const color = React.useMemo(() => {
      if (sev === 3) return "#ef4444";
      if (sev === 2) return "#f59e0b";
      if (sev === 0 || sev === 1) return "#22c55e";
      return undefined;
    }, [sev]);
    
    const iconStyle: React.CSSProperties | undefined = color
      ? { borderColor: color, boxShadow: `0 0 0 2px ${color}` }
      : undefined;

    // Handle box variant for IVAT
    // Di dalam FlowNode component, bagian variant="box"
    if (variant === 'box') {
      const lines = node.label.split('\n');
      return (
        <div className="qc-ivat__box" style={iconStyle} ref={ref} onClick={onClick}>
          <div className="qc-ivat__title">{lines[0] || ''}</div>
          <div className="qc-ivat__sub">{lines[1] || ''}</div>
          <div className="qc-ivat__sub">{lines[2] || ''}</div>
        </div>
      );
}

    // Default variant
    return (
      <div className="qc-node" ref={ref} onClick={onClick} style={{ cursor: onClick ? 'pointer' as const : 'default' }}>
        <div className="qc-node__icon" style={iconStyle}>
          <img src={node.icon} alt={node.id} />
        </div>
        <div className="qc-node__label">
          {node.label.split("\n").map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </div>
      </div>
    );
  }
);
FlowNode.displayName = "FlowNode";

export default function MainPageOverviewQCashFlow(): React.JSX.Element {
  const canvasRef = React.useRef<HTMLDivElement>(null);
  const esbRef = React.useRef<HTMLDivElement>(null);
  const dz2Ref = React.useRef<HTMLDivElement>(null);
  const dzRef = React.useRef<HTMLDivElement>(null);
  const branchRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const domainRef = React.useRef<HTMLDivElement>(null);
  const cwafRef = React.useRef<HTMLDivElement>(null);
  const rgnRef = React.useRef<HTMLDivElement>(null);
  const surroundingRef = React.useRef<HTMLDivElement>(null);
  const mongodbRef = React.useRef<HTMLDivElement>(null);
  const minioRef = React.useRef<HTMLDivElement>(null);
  const edbRef = React.useRef<HTMLDivElement>(null);
  const pdbRef = React.useRef<HTMLDivElement>(null);
  const redisRef = React.useRef<HTMLDivElement>(null);
  const dmzFwRef = React.useRef<HTMLDivElement>(null);
  const coreSwitchRef = React.useRef<HTMLDivElement>(null);
  const dcLtmRef = React.useRef<HTMLDivElement>(null);
  const distributionSwitchRef = React.useRef<HTMLDivElement>(null);
  const borderSwitch2Ref = React.useRef<HTMLDivElement>(null);
  const fwGajahMadaRef = React.useRef<HTMLDivElement>(null);
  const borderSwitch3Ref = React.useRef<HTMLDivElement>(null);
  const spineSwitch3Ref = React.useRef<HTMLDivElement>(null);
  const leafSwitch3Ref = React.useRef<HTMLDivElement>(null);
  const serviceSwitchRef = React.useRef<HTMLDivElement>(null);
  const nsFwRef = React.useRef<HTMLDivElement>(null);
  const coFwRef = React.useRef<HTMLDivElement>(null);
  const accessSwitchRef = React.useRef<HTMLDivElement>(null);
  const borderSwitchRef = React.useRef<HTMLDivElement>(null);
  const spineSwitch2Ref = React.useRef<HTMLDivElement>(null);
  const leafSwitch2Ref = React.useRef<HTMLDivElement>(null);
  const spineSwitchRef = React.useRef<HTMLDivElement>(null);
  const leafSwitchRef = React.useRef<HTMLDivElement>(null);
  const torSwitchRef = React.useRef<HTMLDivElement>(null);

  const [svgSize, setSvgSize] = React.useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [paths, setPaths] = React.useState<{ d: string; key: string }[]>([]);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [expandPos, setExpandPos] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosDZ, setExpandPosDZ] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosIVAT, setExpandPosIVAT] = React.useState<{ top: number; left: number } | null>(null);
  const [ivatAnchor, setIvatAnchor] = React.useState<'gtm' | 'ltm'>('gtm');
  const [expandPosMonitor, setExpandPosMonitor] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosRedis, setExpandPosRedis] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosSurround, setExpandPosSurround] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosLogging, setExpandPosLogging] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosMinio, setExpandPosMinio] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosMongo, setExpandPosMongo] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosPg, setExpandPosPg] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosRGN, setExpandPosRGN] = React.useState<{ top: number; left: number } | null>(null);
  const [expandPosEdb, setExpandPosEdb] = React.useState<{ top: number; left: number } | null>(null);
  const [branchPositions, setBranchPositions] = React.useState<{ top: number; left: number }[]>([]);
  const [severity, setSeverity] = React.useState<Record<string, number>>({
    'domain': 0, // DOMAIN
    'cwaf': 0, // CWAF
    'qcash_internet_module': 0, // qcash_internet_module
    'gtm': 0, // GTM
    'ltm': 0, // LTM
    'dmz_fw': 0, // DMZ FW
    'core_switch': 0, // Core Switch
    'dc_ltm': 0, // DC LTM
    'distribution_switch': 0, // Distribution Switch
    'border_switch_2': 0, // Border Switch 2
    'fw_gajah_mada': 0, // FW Gajah Mada
    'border_switch_3': 0, // Border Switch3
    'spine_switch_3': 0, // Spine Switch3
    'leaf_switch_3': 0, // Leaf Switch3
    'service_switch': 0, // Service Switch
    'ns_fw': 0, // NS FW (Non SSLO)
    'co_fw': 0, // CO FW
    'access_switch': 0, // Access Switch
    'border_switch': 0, // Border Switch
    'spine_switch_2': 0, // Spine Switch2
    'leaf_switch_2': 0, // Leaf Switch2
    'spine_switch': 0, // Spine Switch
    'leaf_switch': 0, // Leaf Switch
    'tor_switch': 0, // TOR Switch
    'apps': 0, // APPS
    'domain-cwaf': 0, // DOMAIN - CWAF
    'cwaf-to-qcash_internet_module': 0, // CWAF - qcash_internet_module
    'internet-gtm': 0, //qcash_internet_module - GTM
    'gtm-ltm': 0, //GTM - LTM
    'ltm-dmz_fw': 0, //LTM - DMZ FW
    'dmz_fw-core_switch': 0, //DMZ FW - Core Switch
    'core_switch-distribution_switch': 0, //Core Switch - Distribution Switch
    'dc_ltm-distribution_switch': 0, //DC LTM - Distribution Switch
    'distribution_switch-border_switch_2': 0, //Distribution Switch - Border Switch 2
    'border_switch_2-fw_gajah_mada': 0, //Border Switch 2 - FW Gajah Mada
    'border_switch_3-spine_switch_3': 0, //Border Switch3 - Spine Switch3
    'spine_switch_3-leaf_switch_3': 0, //Spine Switch3 - Leaf Switch3
    'distribution_switch-co_fw': 0, //Distribution Switch - CO FW
    'co_fw-access_switch': 0, //CO FW - Access Switch
    'access_switch-border_switch': 0, //Access Switch - Border Switch
    'border_switch-spine_switch_2': 0, //Border Switch - Spine Switch2
    'spine_switch_2-leaf_switch_2': 0, //Spine Switch2 - Leaf Switch2
    'border_switch-spine_switch': 0, //Border Switch - Spine Switch
    'spine_switch-leaf_switch': 0, //Spine Switch - Leaf Switch
    'access_switch-tor_switch': 0, //Access Switch - TOR Switch
    'pool-1': 3,
    'pool-2': 3,
    'pool-3': 3,
    'dz-pool-1': 3,
    'dz-pool-2': 0,
    'dz-pool-3': 0
  });

  // qcash_internet_module Module RGN detail data state
  const [internetItems, setInternetItems] = React.useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([]);
  const [internetLoading, setInternetLoading] = React.useState<boolean>(false);
  const [internetError, setInternetError] = React.useState<string | null>(null);
  // LTM detail data state
  const [ltmItems, setLtmItems] = React.useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([]);
  const [ltmLoading, setLtmLoading] = React.useState<boolean>(false);
  const [ltmError, setLtmError] = React.useState<string | null>(null);
  // GTM–LTM line detail state
  const [expandPosGtmLtm, setExpandPosGtmLtm] = React.useState<{ top: number; left: number } | null>(null);
  const [gtmLtmItems, setGtmLtmItems] = React.useState<Array<{ identifier: string; identifier_name?: string; severity?: number }>>([]);
  const [gtmLtmLoading, setGtmLtmLoading] = React.useState<boolean>(false);
  const [gtmLtmError, setGtmLtmError] = React.useState<string | null>(null);

  // Flow tree API state
  const [loadingFlow, setLoadingFlow] = useState<boolean>(false);
  const [flowError, setFlowError] = useState<string | null>(null);

  // Latest alerts API state
  const [latestAlerts, setLatestAlerts] = useState<any[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState<boolean>(false);
  const [alertsError, setAlertsError] = useState<string | null>(null);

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

    // Nodes
    setIf('qcash_internet_module', pickSeverity(items, 'node', 'qcash_internet_module'));
    setIf('redis', pickSeverity(items, 'node', 'redis'));
    setIf('minio', pickSeverity(items, 'node', 'minio'));
    setIf('edb', pickSeverity(items, 'node', 'edb'));
    setIf('pg', pickSeverity(items, 'node', 'pdb'));
    setIf('log', pickSeverity(items, 'node', 'logging'));
    setIf('surrounding', pickSeverity(items, 'node', 'surrounding'));
    setIf('mongodb', pickSeverity(items, 'node', 'mongodb'));

    // Lines
    setIf('gtm-ltm', pickSeverity(items, 'line', 'line_gtm_to_ltm'));
    setIf('qcash_internet_module-gtm', max2(
      pickSeverity(items, 'line', 'line_internet_to_gtm'),
      pickSeverity(items, 'line', 'line_gtm_to_internet')
    ));

    return result;
  }, []);

  const timerange = 3;

  // Function to format metric values
  const formatMetricValue = (metric: string, value: number | undefined): string => {
    if (value === undefined || value === null) return 'N/A';
    
    switch (metric) {
      case 'ResponseTime':
        return `${value.toFixed(2)} ms`;
      case 'FailureRate':
        return `${value.toFixed(2)}%`;
      // case 'SuccessCount':
      //   return value.toLocaleString();
      default:
        return value.toString();
    }
  };

  // Fetch flow tree severities on mount and every 60s (aligned to minute boundaries)
  useEffect(() => {
    let aborted = false;

    const load = async () => {
      try {
        setLoadingFlow(true);
        setFlowError(null);

        const now = new Date();
        const currentMinute = new Date(now);
        currentMinute.setSeconds(0, 0);
        const previousMinute = new Date(currentMinute);
        previousMinute.setMinutes(previousMinute.getMinutes() - timerange);

        const items = await fetchQcashFlowTree(config.apiBase, previousMinute, currentMinute);
        if (aborted) return;
        const updates = buildSeverityFromApi(items);
        setSeverity((prev) => ({ ...prev, ...updates }));
      } catch (err) {
        if (!aborted) setFlowError(err instanceof Error ? err.message : 'Failed to fetch flow tree');
      } finally {
        if (!aborted) setLoadingFlow(false);
      }
    };

    // Align first call to next minute boundary, then every 60s
    const schedule = () => {
      const now = new Date();
      const msToNextMinute = 30000 - (now.getSeconds() * 1000 + now.getMilliseconds());
      const first = setTimeout(() => {
        load();
        const interval = setInterval(load, 30000);
        (load as any)._interval = interval;
      }, Math.max(msToNextMinute, 1));
      (load as any)._timeout = first;
    };

    // Initial immediate load, then align
    load();
    schedule();

    return () => {
      aborted = true;
      const t = (load as any)._timeout as number | undefined;
      const i = (load as any)._interval as number | undefined;
      if (t) clearTimeout(t);
      if (i) clearInterval(i);
    };
  }, [buildSeverityFromApi]);

  // Fetch latest alerts on mount and every 60s (aligned to minute boundaries)
  useEffect(() => {
    let aborted = false;

    const loadAlerts = async () => {
      try {
        setLoadingAlerts(true);
        setAlertsError(null);

        const now = new Date();
        const currentMinute = new Date(now);
        currentMinute.setSeconds(0, 0);
        const previousMinute = new Date(currentMinute);
        previousMinute.setMinutes(previousMinute.getMinutes() - timerange);

        const alerts = await fetchLatestAlertsQcash(config.apiBase, previousMinute, currentMinute);
        if (aborted) return;
        console.log('Latest alerts fetched:', alerts.length, 'items');
        console.log('Sample alert:', alerts[0]); // Debug sample data
        setLatestAlerts(alerts);
      } catch (err) {
        if (!aborted) setAlertsError(err instanceof Error ? err.message : 'Failed to fetch latest alerts');
      } finally {
        if (!aborted) setLoadingAlerts(false);
      }
    };

    // Align first call to next minute boundary, then every 60s
    const schedule = () => {
      const now = new Date();
      const msToNextMinute = 30000 - (now.getSeconds() * 1000 + now.getMilliseconds());
      const first = setTimeout(() => {
        loadAlerts();
        const interval = setInterval(loadAlerts, 30000);
        (loadAlerts as any)._interval = interval;
      }, Math.max(msToNextMinute, 1));
      (loadAlerts as any)._timeout = first;
    };

    // Initial immediate load, then align
    loadAlerts();
    schedule();

    return () => {
      aborted = true;
      const t = (loadAlerts as any)._timeout as number | undefined;
      const i = (loadAlerts as any)._interval as number | undefined;
      if (t) clearTimeout(t);
      if (i) clearInterval(i);
    };
  }, []);

  // Fetch severity values for lines/nodes from backend (example: line_gtm_to_ltm → 'gtm-ltm')
  const formatWIB = (d: Date) => {
    const wib = new Date(new Date(d).toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = wib.getFullYear();
    const MM = pad(wib.getMonth() + 1);
    const dd = pad(wib.getDate());
    const hh = pad(wib.getHours());
    const mm = pad(wib.getMinutes());
    const ss = pad(wib.getSeconds());
    return `${yyyy}-${MM}-${dd} ${hh}:${mm}:${ss}`;
  };

  // Canvas size is now static - no dynamic resizing
  const ensureCanvasFitsPanel = React.useCallback(() => {
    // Canvas size is fixed, no need to adjust based on panels
    return;
  }, []);

  // Helper function to constrain expand panel position within canvas bounds
  const constrainExpandPosition = React.useCallback((desiredLeft: number, desiredTop: number, panelWidth: number, panelHeight: number = 400) => {
    const canvas = canvasRef.current;
    if (!canvas) return { left: desiredLeft, top: desiredTop };
    
    const margin = 16;
    const canvasWidth = 1300; // Fixed canvas width
    const canvasHeight = 900; // Fixed canvas height
    
    // Constrain horizontal position - ensure panel doesn't go beyond right edge
    const maxLeft = canvasWidth - panelWidth - margin;
    const left = Math.max(margin, Math.min(desiredLeft, maxLeft));
    
    // Constrain vertical position - ensure panel doesn't go beyond bottom edge
    const maxTop = canvasHeight - panelHeight - margin;
    const top = Math.max(margin, Math.min(desiredTop, maxTop));
    
    return { left, top };
  }, []);

  // // Tambahkan setelah const nodes = [...]
  // const ispProviders = [
  //   { id: "telkom-mix", name: "Telkom Mix GTI", severity: 1, icon: "/assets/dashboard/overview/node-icon-network.svg" },
  //   { id: "linknet", name: "Linknet GTI", severity: 0, icon: "/assets/dashboard/overview/node-icon-network.svg" },
  //   { id: "indosat", name: "Direct Peering Indosat GTI", severity: 2, icon: "/assets/dashboard/overview/node-icon-network.svg" },
  //   { id: "telkomsel", name: "Direct Peering Telkomsel GTI", severity: 1, icon: "/assets/dashboard/overview/node-icon-network.svg" },
  //   { id: "xl", name: "Direct Peering XL GTI", severity: 3, icon: "/assets/dashboard/overview/node-icon-network.svg" }
  // ];

  const getLineColor = React.useCallback((sev?: number) => {
    if (sev === 3) return '#ef4444';
    if (sev === 2) return '#f59e0b';
    if (sev === 0 || sev === 1) return '#22c55e';
    return '#22c55e';
  }, []);

  const ivatDevices = [
    { 
      id: "psc-in-as-53", 
      title: "PSC-IN-AS 2& 3", 
      subtitle: "eth 1/53", 
      severity: 0 
    },
    { 
      id: "psc-in-as-54", 
      title: "PSC-IN-AS 2& 3", 
      subtitle: "eth 1/54", 
      severity: 0 
    },
    { 
      id: "rgn-dz-lb-23", 
      title: "RGN-DZ-LB 1&2", 
      subtitle: "2.3", 
      severity: 0 
    },
    { 
      id: "rgn-dz-lb-24", 
      title: "RGN-DZ-LB 1&2", 
      subtitle: "2.4", 
      severity: 0 
    }
  ];

  const [showConnections, setShowConnections] = useState(true);

  const renderIVATConnections = () => {
    if (!showConnections) return null;
    
    return (
      <svg 
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        viewBox="0 0 400 300"
      >
        <defs>
          <marker id="arrowhead-ivat" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#22c55e" />
          </marker>
        </defs>
        
        {/* Direct connections */}
        <path 
          d="M 100 80 L 100 220" 
          stroke="#22c55e" 
          strokeWidth="2" 
          fill="none"
          markerEnd="url(#arrowhead-ivat)" 
        />
        <path 
          d="M 300 80 L 300 220" 
          stroke="#f59e0b" 
          strokeWidth="2" 
          fill="none"
          markerEnd="url(#arrowhead-ivat)" 
        />
        
        {/* Cross connections */}
        <path 
          d="M 100 80 Q 200 150 300 220" 
          stroke="#ef4444" 
          strokeWidth="2" 
          fill="none"
          markerEnd="url(#arrowhead-ivat)" 
        />
        <path 
          d="M 300 80 Q 200 150 100 220" 
          stroke="#3b82f6" 
          strokeWidth="2" 
          fill="none"
          markerEnd="url(#arrowhead-ivat)" 
        />
      </svg>
    );
  };

  const computePaths = React.useCallback(() => {
    const canvas = canvasRef.current;
    const esbEl = esbRef.current;
    if (!canvas || !esbEl) return;
    const canvasRect = canvas.getBoundingClientRect();
    const esbRect = esbEl.getBoundingClientRect();

    const centerX = esbRect.left - canvasRect.left + esbRect.width / 2;
    const centerY = esbRect.top - canvasRect.top + esbRect.height / 2;

    const newPaths: { d: string; key: string }[] = [];

    // Diagonal connection from CWAF to RGN (top row to bottom row)
    const cwafEl = cwafRef.current;
    const rgnEl = rgnRef.current;
    if (cwafEl && rgnEl) {
      const cRect = cwafEl.getBoundingClientRect();
      const rRect = rgnEl.getBoundingClientRect();
      const startX = cRect.left - canvasRect.left + cRect.width / 2;
      const startY = cRect.bottom - canvasRect.top + 6;
      const endX = rRect.left - canvasRect.left + rRect.width / 2;
      const endY = rRect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'cwaf-to-qcash_internet_module' });
    }

    // Vertical connection from Core Switch to Distribution Switch
    const coreSwitchEl = coreSwitchRef.current;
    const distributionSwitchEl = distributionSwitchRef.current;
    if (coreSwitchEl && distributionSwitchEl) {
      const coreRect = coreSwitchEl.getBoundingClientRect();
      const distRect = distributionSwitchEl.getBoundingClientRect();
      const startX = coreRect.left - canvasRect.left + coreRect.width / 2;
      const startY = coreRect.bottom - canvasRect.top + 6;
      const endX = distRect.left - canvasRect.left + distRect.width / 2;
      const endY = distRect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'core_switch-distribution_switch' });
    }

    // Horizontal connection from DC LTM to Distribution Switch
    const dcLtmEl = dcLtmRef.current;
    if (dcLtmEl && distributionSwitchEl) {
      const dcLtmRect = dcLtmEl.getBoundingClientRect();
      const distRect = distributionSwitchEl.getBoundingClientRect();
      const startX = dcLtmRect.right - canvasRect.left + 6;
      const startY = dcLtmRect.top - canvasRect.top + dcLtmRect.height / 2;
      const endX = distRect.left - canvasRect.left - 6;
      const endY = distRect.top - canvasRect.top + distRect.height / 2;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'dc_ltm-distribution_switch' });
    }

    // Horizontal connection from Distribution Switch to Border Switch 2
    const borderSwitch2El = borderSwitch2Ref.current;
    if (distributionSwitchEl && borderSwitch2El) {
      const distRect = distributionSwitchEl.getBoundingClientRect();
      const border2Rect = borderSwitch2El.getBoundingClientRect();
      const startX = distRect.right - canvasRect.left + 6;
      const startY = distRect.top - canvasRect.top + distRect.height / 2;
      const endX = border2Rect.left - canvasRect.left - 6;
      const endY = border2Rect.top - canvasRect.top + border2Rect.height / 2;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'distribution_switch-border_switch_2' });
    }

    // Horizontal connection from Border Switch 2 to FW Gajah Mada
    const fwGajahMadaEl = fwGajahMadaRef.current;
    if (borderSwitch2El && fwGajahMadaEl) {
      const border2Rect = borderSwitch2El.getBoundingClientRect();
      const fwGajahMadaRect = fwGajahMadaEl.getBoundingClientRect();
      const startX = border2Rect.right - canvasRect.left + 6;
      const startY = border2Rect.top - canvasRect.top + border2Rect.height / 2;
      const endX = fwGajahMadaRect.left - canvasRect.left - 6;
      const endY = fwGajahMadaRect.top - canvasRect.top + fwGajahMadaRect.height / 2;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'border_switch_2-fw_gajah_mada' });
    }

    // Vertical connection from Border Switch3 to Spine Switch3
    const borderSwitch3El = borderSwitch3Ref.current;
    const spineSwitch3El = spineSwitch3Ref.current;
    if (borderSwitch3El && spineSwitch3El) {
      const border3Rect = borderSwitch3El.getBoundingClientRect();
      const spine3Rect = spineSwitch3El.getBoundingClientRect();
      const startX = border3Rect.left - canvasRect.left + border3Rect.width / 2;
      const startY = border3Rect.bottom - canvasRect.top + 6;
      const endX = spine3Rect.left - canvasRect.left + spine3Rect.width / 2;
      const endY = spine3Rect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'border_switch_3-spine_switch_3' });
    }

    // Vertical connection from Spine Switch3 to Leaf Switch3
    const leafSwitch3El = leafSwitch3Ref.current;
    if (spineSwitch3El && leafSwitch3El) {
      const spine3Rect = spineSwitch3El.getBoundingClientRect();
      const leaf3Rect = leafSwitch3El.getBoundingClientRect();
      const startX = spine3Rect.left - canvasRect.left + spine3Rect.width / 2;
      const startY = spine3Rect.bottom - canvasRect.top + 6;
      const endX = leaf3Rect.left - canvasRect.left + leaf3Rect.width / 2;
      const endY = leaf3Rect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'spine_switch_3-leaf_switch_3' });
    }


    // Vertical connection from Distribution Switch to CO FW
    const coFwEl = coFwRef.current;
    if (distributionSwitchEl && coFwEl) {
      const distRect = distributionSwitchEl.getBoundingClientRect();
      const coFwRect = coFwEl.getBoundingClientRect();
      const startX = distRect.left - canvasRect.left + distRect.width / 2;
      const startY = distRect.bottom - canvasRect.top + 6;
      const endX = coFwRect.left - canvasRect.left + coFwRect.width / 2;
      const endY = coFwRect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'distribution_switch-co_fw' });
    }

    // Vertical connection from CO FW to Access Switch
    const accessSwitchEl = accessSwitchRef.current;
    if (coFwEl && accessSwitchEl) {
      const coFwRect = coFwEl.getBoundingClientRect();
      const accessRect = accessSwitchEl.getBoundingClientRect();
      const startX = coFwRect.left - canvasRect.left + coFwRect.width / 2;
      const startY = coFwRect.bottom - canvasRect.top + 6;
      const endX = accessRect.left - canvasRect.left + accessRect.width / 2;
      const endY = accessRect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'co_fw-access_switch' });
    }

    // Horizontal connection from Access Switch to Border Switch
    const borderSwitchEl = borderSwitchRef.current;
    if (accessSwitchEl && borderSwitchEl) {
      const accessRect = accessSwitchEl.getBoundingClientRect();
      const borderRect = borderSwitchEl.getBoundingClientRect();
      const startX = accessRect.right - canvasRect.left + 6;
      const startY = accessRect.top - canvasRect.top + accessRect.height / 2;
      const endX = borderRect.left - canvasRect.left - 6;
      const endY = borderRect.top - canvasRect.top + borderRect.height / 2;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'access_switch-border_switch' });
    }

    // Vertical connection from Border Switch to Spine Switch2
    const spineSwitch2El = spineSwitch2Ref.current;
    if (borderSwitchEl && spineSwitch2El) {
      const borderRect = borderSwitchEl.getBoundingClientRect();
      const spine2Rect = spineSwitch2El.getBoundingClientRect();
      const startX = borderRect.left - canvasRect.left + borderRect.width / 2;
      const startY = borderRect.bottom - canvasRect.top + 6;
      const endX = spine2Rect.left - canvasRect.left + spine2Rect.width / 2;
      const endY = spine2Rect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'border_switch-spine_switch_2' });
    }

    // Vertical connection from Spine Switch2 to Leaf Switch2
    const leafSwitch2El = leafSwitch2Ref.current;
    if (spineSwitch2El && leafSwitch2El) {
      const spine2Rect = spineSwitch2El.getBoundingClientRect();
      const leaf2Rect = leafSwitch2El.getBoundingClientRect();
      const startX = spine2Rect.left - canvasRect.left + spine2Rect.width / 2;
      const startY = spine2Rect.bottom - canvasRect.top + 6;
      const endX = leaf2Rect.left - canvasRect.left + leaf2Rect.width / 2;
      const endY = leaf2Rect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'spine_switch_2-leaf_switch_2' });
    }

    // Vertical connection from Border Switch to Spine Switch
    const spineSwitchEl = spineSwitchRef.current;
    if (borderSwitchEl && spineSwitchEl) {
      const borderRect = borderSwitchEl.getBoundingClientRect();
      const spineRect = spineSwitchEl.getBoundingClientRect();
      const startX = borderRect.left - canvasRect.left + borderRect.width / 2;
      const startY = borderRect.bottom - canvasRect.top + 6;
      const endX = spineRect.left - canvasRect.left + spineRect.width / 2;
      const endY = spineRect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'border_switch-spine_switch' });
    }

    // Vertical connection from Spine Switch to Leaf Switch
    const leafSwitchEl = leafSwitchRef.current;
    if (spineSwitchEl && leafSwitchEl) {
      const spineRect = spineSwitchEl.getBoundingClientRect();
      const leafRect = leafSwitchEl.getBoundingClientRect();
      const startX = spineRect.left - canvasRect.left + spineRect.width / 2;
      const startY = spineRect.bottom - canvasRect.top + 6;
      const endX = leafRect.left - canvasRect.left + leafRect.width / 2;
      const endY = leafRect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'spine_switch-leaf_switch' });
    }

    // Vertical connection from Access Switch to TOR Switch
    const torSwitchEl = torSwitchRef.current;
    if (accessSwitchEl && torSwitchEl) {
      const accessRect = accessSwitchEl.getBoundingClientRect();
      const torRect = torSwitchEl.getBoundingClientRect();
      const startX = accessRect.left - canvasRect.left + accessRect.width / 2;
      const startY = accessRect.bottom - canvasRect.top + 6;
      const endX = torRect.left - canvasRect.left + torRect.width / 2;
      const endY = torRect.top - canvasRect.top - 6;
      const d = `M ${startX},${startY} L ${endX},${endY}`;
      newPaths.push({ d, key: 'access_switch-tor_switch' });
    }

    // Arrange nodes to match bus topology under APPS
      const branchAll = nodes.slice(6);
    const positions: { top: number; left: number }[] = Array(branchAll.length).fill({ top: centerY, left: centerX });

    // Right-side nodes (Surrounding, Logging) positioned to the right of APPS
      const idxSur = branchAll.findIndex(n => n.id === 'surrounding');
      const idxLog = branchAll.findIndex(n => n.id === 'log');
      const rightX = Math.min(canvas.clientWidth - 120, centerX + 420);
      if (idxSur >= 0) positions[idxSur] = { left: rightX, top: centerY - 150}; // Sejajar horizontal dengan APPS
      if (idxLog >= 0) positions[idxLog] = { left: rightX, top: centerY - 50 }; // Sejajar vertikal dengan surrounding

    // Row of data stores below a horizontal bus
    const rowIds = ['mongodb', 'minio', 'edb', 'pg', 'redis'];
      const present = rowIds.filter(id => branchAll.findIndex(n => n.id === id) >= 0);
    const padding = 64;
    const busY = centerY + 220;
    const rowY = busY + 160;
    const xLeft = Math.max(padding, centerX - 520);
    const xRight = Math.min(canvas.clientWidth - padding, centerX + 320);
    const span = Math.max(200, xRight - xLeft);
    const spacing = present.length > 1 ? span / (present.length - 1) : 0;
        present.forEach((id, i) => {
          const idx = branchAll.findIndex(n => n.id === id);
      if (idx >= 0) positions[idx] = { left: xLeft + i * spacing, top: rowY };
        });

      setBranchPositions(positions);

    // Build coordinates for nodes from rendered elements (after absolute positioning)
    const coords: { endX: number; endY: number; key: string; topY: number }[] = [];
    branchRefs.current.forEach((child, idx) => {
      if (!child) return;
      const nodeEl = child.querySelector('.qc-node') as HTMLDivElement | null;
      const targetEl = nodeEl || child;
      const endRect = targetEl.getBoundingClientRect();
      const targetX = endRect.left - canvasRect.left + endRect.width / 2;
      const targetY = endRect.top - canvasRect.top + endRect.height / 2;
      const topY = endRect.top - canvasRect.top; // for drops, aim for top edge
      const key = (nodes[6 + idx] as any)?.id ?? `branch-${idx}`;
      coords.push({ endX: targetX, endY: targetY, key, topY });
    });

    // 1) Vertical from APPS to bus, and bus horizontal (auto-fit to drops extents)
    // Removed apps-bus line
    const busY2 = centerY + 220;
    // compute horizontal bus length based on outermost drop targets, with padding
    const dropKeysForBus = new Set(['mongodb','minio','edb','pg','redis']);
    const rowCoordsForBus = coords.filter((c) => dropKeysForBus.has(c.key));
    const defaultHalfSpan = 560;
    const edgePadding = 0;
    const leftBound = rowCoordsForBus.length ? Math.min(...rowCoordsForBus.map((c) => c.endX)) : (centerX - defaultHalfSpan);
    const rightBound = rowCoordsForBus.length ? Math.max(...rowCoordsForBus.map((c) => c.endX)) : (centerX + defaultHalfSpan);
    const busLeft = Math.max(32, Math.floor(leftBound - edgePadding));
    const busRight = Math.min(canvas.clientWidth - 32, Math.ceil(rightBound + edgePadding));
    newPaths.push({ d: `M ${busLeft},${busY2} L ${busRight},${busY2}`, key: 'bus' });

    // 2) Vertical drops from bus to each row node
    const rowSet = new Set(['mongodb','minio','edb','pg','redis']);
    coords.forEach((c) => {
      if (rowSet.has(c.key)) {
        const endY = c.topY - 8; // stop slightly above node
        const d = `M ${c.endX},${busY2} L ${c.endX},${endY}`;
        newPaths.push({ d, key: `drop-${c.key}` });
      }
    });

    // 3) Horizontal line from APPS that splits to surrounding and logging (as shown in diagram)
    const surrounding = coords.find((c) => c.key === 'surrounding');
    const logging = coords.find((c) => c.key === 'log');
    
    if (surrounding && logging) {
      // Start horizontal line from right edge of APPS
      const startX = esbRect.right - canvasRect.left + 6;
      const startY = centerY;
      
      // Calculate split point - halfway between APPS and the rightmost node
      const splitX = Math.min(surrounding.endX, logging.endX) - 200; // 100px before the nodes
      
      // Main horizontal line from APPS to split point
      // Removed apps-horizontal line
      
      // Split to surrounding (horizontal path - connect to center of surrounding node)
      const surroundingCenterX = surrounding.endX;
      const surroundingCenterY = surrounding.endY;
      newPaths.push({ d: `M ${splitX},${startY} L ${surroundingCenterX},${surroundingCenterY}`, key: 'surrounding' });
      
      // Split to logging (vertical down then horizontal right - connect to center of logging node)
      const loggingCenterX = logging.endX;
      const loggingCenterY = logging.endY;
      const downY = loggingCenterY; // Go down to the same Y level as logging node
      newPaths.push({ d: `M ${splitX},${startY} L ${splitX},${downY} L ${loggingCenterX},${loggingCenterY}`, key: 'log' });
    } else if (surrounding || logging) {
      // Fallback to direct lines if only one node exists
      const startOffset = Math.max(esbRect.width, esbRect.height) / 2 + 6;
      const directSet = new Set(['surrounding','log']);
      coords.forEach((c) => {
        if (!directSet.has(c.key)) return;
        const dx = c.endX - centerX;
        const dy = c.endY - centerY;
        const len = Math.hypot(dx, dy) || 1;
        const sx = centerX + (dx / len) * startOffset;
        const sy = centerY + (dy / len) * startOffset;
        // Connect to center of the node
        const nodeCenterX = c.endX;
        const nodeCenterY = c.endY;
        const d = `M ${sx},${sy} L ${nodeCenterX},${nodeCenterY}`;
        newPaths.push({ d, key: c.key });
      });
    }

    // Update size first to avoid brief zero-size gradients/paths
    setSvgSize({ w: canvas.clientWidth, h: canvas.clientHeight });
    setPaths(newPaths);
  }, []);

  React.useEffect(() => {
    computePaths();
    const onResize = () => computePaths();
    window.addEventListener("resize", onResize);
    const id = setInterval(() => { computePaths(); ensureCanvasFitsPanel(); }, 300); // recalc & resize canvas
    return () => {
      window.removeEventListener("resize", onResize);
      clearInterval(id);
    };
  }, [computePaths, ensureCanvasFitsPanel]);


  React.useEffect(() => {
    if (expandedId !== 'qcash_internet_module') { 
      setExpandPosRGN(null); 
      setInternetItems([]);
      setInternetError(null);
      setInternetLoading(false);
      return; 
    }
    const computeExpandPos = () => {
      const canvas = canvasRef.current;
      const node = rgnRef.current;
      if (!canvas || !node) return;
      const panelEl = canvas.querySelector('.qc-expand--side') as HTMLDivElement | null;
      const panelWidth = panelEl?.offsetWidth ?? 400; // Default width if not available
      const margin = 16;
      const canvasRect = canvas.getBoundingClientRect();
      const rect = node.getBoundingClientRect();
      const desiredLeft = rect.right - canvasRect.left + margin;
      const desiredTop = rect.top - canvasRect.top - 8;
      
      // Use helper function to constrain position within canvas bounds
      const { left, top } = constrainExpandPosition(desiredLeft, desiredTop, panelWidth);
      setExpandPosRGN({ top, left });
    };
    computeExpandPos(); ensureCanvasFitsPanel();
    window.addEventListener('resize', computeExpandPos);
    const id = setInterval(computeExpandPos, 300);

    // Load qcash_internet_module Module RGN detail (component_name: qcash_internet_module)
    const now = new Date();
    const currentMinute = new Date(now); currentMinute.setSeconds(0,0);
    const previousMinute = new Date(currentMinute); previousMinute.setMinutes(previousMinute.getMinutes() - timerange);
    setInternetLoading(true); setInternetError(null);
    // backend route uses path param; we'll hit /qcash_internet_module?component_name=qcash_internet_module if needed, but
    // based on our convention we use component slug string
    fetchQcashFlowTreeDetail(config.apiBase, 'qcash_internet_module', previousMinute, currentMinute)
      .then((data) => setInternetItems(Array.isArray(data) ? data : []))
      .catch((err) => setInternetError(err instanceof Error ? err.message : 'Failed to load qcash_internet_module module detail'))
      .finally(() => setInternetLoading(false));

    return () => { window.removeEventListener('resize', computeExpandPos); clearInterval(id); };
  }, [expandedId, ensureCanvasFitsPanel, constrainExpandPosition]);
  
  // Prepare branches with a centered spacer so left and right are symmetrical
  const branchNodes = React.useMemo(() => nodes.slice(6), []);

  const branchesContent: React.ReactNode[] = [];
 
  const onPathClick = React.useCallback((path: { d: string; key: string }) => {
    const idx = branchNodes.findIndex(n => n.id === path.key);
    const target = idx >= 0 ? branchRefs.current[idx] : null;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      target.classList.add('is-active');
      window.setTimeout(() => target.classList.remove('is-active'), 1200);
    }
    // placeholder: attach custom action per line here if needed
  }, [branchNodes]);

  const onMainLineClick = React.useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const line = e.currentTarget as HTMLDivElement;
    const prev = line.previousElementSibling as HTMLElement | null;
    const next = line.nextElementSibling as HTMLElement | null;
    const target = (next && next.classList.contains('qc-node')) ? next : (prev && prev.classList.contains('qc-node') ? prev : null);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      target.classList.add('is-active');
      window.setTimeout(() => target.classList.remove('is-active'), 1200);
    }
  }, []);

  const onMainLineKeyDown = React.useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const line = e.currentTarget as HTMLDivElement;
      const prev = line.previousElementSibling as HTMLElement | null;
      const next = line.nextElementSibling as HTMLElement | null;
      const target = (next && next.classList.contains('qc-node')) ? next : (prev && prev.classList.contains('qc-node') ? prev : null);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        target.classList.add('is-active');
        window.setTimeout(() => target.classList.remove('is-active'), 1200);
      }
    }
  }, []);

  const pathByKey = React.useMemo(() => {
    const map: Record<string, string> = {};
    paths.forEach((p) => { map[p.key] = p.d; });
    return map;
  }, [paths]);

  const renderPath = React.useCallback((key: string) => {
    const d = pathByKey[key];
    if (!d) return null;
    // Determine path type first
    const isBus = key === 'bus';
    const isDrop = key.startsWith('drop-');
    const isDirect = key === 'surrounding' || key === 'log';
    // For drops, severity should follow the related node (or apps-node line if present)
    const baseKey = isDrop ? key.slice(5) : key;
    const appsKey = `apps-${baseKey}` as keyof typeof severity;
    const sev = (severity as any)[appsKey] ?? (severity as any)[baseKey] ?? 0;
    const color = getLineColor(sev);
    const gradId = `qc-grad-${key}`;

    // Align gradient along the actual path (fixes vertical lines showing no color)
    const m = d.match(/M\s*([\d.]+),([\d.]+)\s*L\s*([\d.]+),([\d.]+)/);
    const x1 = m ? parseFloat(m[1]) : 0;
    const y1 = m ? parseFloat(m[2]) : 0;
    const x2 = m ? parseFloat(m[3]) : svgSize.w;
    const y2 = m ? parseFloat(m[4]) : 0;
    const isSmallIn = false;

    return (
      <g key={key}>
        <defs>
          <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
            <stop offset="0%" stopColor="#2f3b52" />
            <stop offset="50%" stopColor={color} />
            <stop offset="100%" stopColor="#2f3b52" />
          </linearGradient>
        </defs>
        <path d={d} onClick={() => key === 'redis' ? setExpandedId(expandedId === 'apps-redis' ? null : 'apps-redis') : onPathClick({ d, key })} className={`qc-svg__line qc-svg__line--${key}`} style={
          isBus
            ? { stroke: '#2f3b52', strokeWidth: 3 } // ketebalan garis bus
            : isDrop
              ? { stroke: '#2f3b52', strokeWidth: 3} // ketebalan garis drop
              : undefined
        } />
        {/* Overlay with severity color. For drops, also show colored stroke (no pulse) */}
        {(sev >= 0 && !isBus && !isSmallIn) && (
          <path
            d={d}
            onClick={() => key === 'redis' ? setExpandedId(expandedId === 'apps-redis' ? null : 'apps-redis') : onPathClick({ d, key })}
            className={`qc-svg__pulse qc-svg__pulse--${key}`}
            style={{
              stroke: `url(#${gradId})`,
              strokeDasharray: isDrop ? undefined : undefined,
              animationDuration: isDrop ? undefined : undefined,
              strokeWidth: isDrop ? 4 : undefined
            }}
          />
        )}
      </g>
    );
  }, [getLineColor, onPathClick, pathByKey, severity, svgSize]);

  const explicitKeys = React.useMemo(() => (
    [
      'cwaf-to-qcash_internet_module',
      'core_switch-distribution_switch',
      'dc_ltm-distribution_switch',
      'distribution_switch-border_switch_2',
      'border_switch_2-fw_gajah_mada',
      'border_switch_3-spine_switch_3',
      'spine_switch_3-leaf_switch_3',
      'distribution_switch-co_fw',
      'co_fw-access_switch',
      'access_switch-border_switch',
      'border_switch-spine_switch_2',
      'spine_switch_2-leaf_switch_2',
      'border_switch-spine_switch',
      'spine_switch-leaf_switch',
      'access_switch-tor_switch',
      'surrounding','log',
      'drop-redis','drop-minio','drop-edb','drop-pg','drop-mongodb',
      'redis','minio','edb','pg','mongodb',
      'bus',
      'mongo2-top','mongo2-down','mongo2-in',
      'minio2-top','minio2-down','minio2-in',
      'edb-left-top','edb-left-down','edb-left-in',
      'edb-right-top','edb-right-down','edb-right-in',
      'pg2-top','pg2-down','pg2-in',
      'redis2-top','redis2-down','redis2-in'
    ]
  ), []);

  // Derive Problem Breakdown items from latest alerts API
  const problemItems = React.useMemo(() => {
    console.log('Processing problemItems, latestAlerts.length:', latestAlerts.length);
    // Use latest alerts data if available, otherwise fallback to hardcoded data
    if (latestAlerts.length > 0) {
      const processedItems = latestAlerts
        .map((alert, index) => {
          // Extract component type from detail if title is empty
          let title = alert.title;
          if (!title || title.trim() === '') {
          }

          return {
            id: `alert-${index}`,
            title: title,
            subtitle: alert.detail || 'No details',
            ip: '', // Not available in latest alert response
            sev: convertSeverityToNumber(alert.severity),
            desc: alert.desc || 'No description available',
            time: alert.time || 'Unknown time'
          };
        })
        .filter((item) => item.sev > 0) // Only show items with severity > 0
        .sort((a, b) => b.sev - a.sev);
      
      console.log('Processed problemItems:', processedItems.length, 'items');
      return processedItems;
    }

    // Return empty array if no alerts available
    return [];
  }, [latestAlerts, severity]);

  return (
    <div className="qc-page">
      

      <div className="qc-layout">
        <div className="qc-canvas" ref={canvasRef}>
        <svg className="qc-svg" width={svgSize.w} height={svgSize.h}>
          <defs>
            <marker id="qc-arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#2f3b52" />
            </marker>
          </defs>
          {renderPath('cwaf-to-qcash_internet_module')}
          {renderPath('core_switch-distribution_switch')}
          {renderPath('dc_ltm-distribution_switch')}
          {renderPath('distribution_switch-border_switch_2')}
          {renderPath('border_switch_2-fw_gajah_mada')}
          {renderPath('border_switch_3-spine_switch_3')}
          {renderPath('spine_switch_3-leaf_switch_3')}
          {renderPath('distribution_switch-co_fw')}
          {renderPath('co_fw-access_switch')}
          {renderPath('access_switch-border_switch')}
          {renderPath('border_switch-spine_switch_2')}
          {renderPath('spine_switch_2-leaf_switch_2')}
          {renderPath('border_switch-spine_switch')}
          {renderPath('spine_switch-leaf_switch')}
          {renderPath('access_switch-tor_switch')}
          {renderPath('bus')}
          {renderPath('surrounding')}
          {renderPath('log')}
          {renderPath('drop-redis')}
          {renderPath('drop-minio')}
          {renderPath('drop-edb')}
          {renderPath('drop-pg')}
          {renderPath('drop-mongodb')}
          {renderPath('redis')}
          {renderPath('minio')}
          {renderPath('edb')}
          {renderPath('pg')}
          {renderPath('mongodb')}
          {Object.keys(pathByKey)
            .filter((k) => !explicitKeys.includes(k))
            .map((k) => renderPath(k))}
        </svg>
        <div className="qc-top">
          <div className="qc-top__row">
            <FlowNode node={nodes[0]} ref={domainRef} sev={severity[nodes[0].id]} />
            <div
              className={`qc-line qc-line--h ${severity['domain-cwaf'] >= 0 ? 'is-animated' : ''}`}
              role="button"
              tabIndex={0}
              onClick={onMainLineClick}
              onKeyDown={onMainLineKeyDown}
              style={{ background: '#2f3b52', ['--sev-color' as any]: getLineColor(severity['domain-cwaf']) }}
            />
            <FlowNode node={nodes[1]} ref={cwafRef} sev={severity[nodes[1].id]} />
          </div>
        
        {/* Dashed horizontal line between CWAF and Internet Module */}
        <div className="qc-dashed-line">
          <div className="qc-dashed-line__content"></div>
        </div>

        {/* Vertical line connecting CWAF to Internet Module */}
        <div className="qc-vertical-connector">
          <div className="qc-vertical-connector__line"></div>
        </div>

        {/* Line qcash_internet_module Module RGN to GTM */}
          <div className="qc-top__row">
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[2]} 
              ref={rgnRef} 
              onClick={() => setExpandedId(expandedId === 'qcash_internet_module' ? null : 'qcash_internet_module')}
              sev={severity[nodes[2].id]} 
            />
            <div
              className={`qc-line qc-line--h ${severity['qcash_internet_module-gtm'] >= 0 ? 'is-animated' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => { setIvatAnchor('gtm'); setExpandedId(expandedId === 'ivat' ? null : 'ivat'); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIvatAnchor('gtm');
                  setExpandedId(expandedId === 'ivat' ? null : 'ivat');
                }
              }}
              aria-label="Show IVAT data source"
              title="Show IVAT data source"
              style={{ background: '#2f3b52', ['--sev-color' as any]: getLineColor(severity['qcash_internet_module-gtm']) }}
            />
            <FlowNode node={nodes[3]} onClick={() => setExpandedId(expandedId === nodes[3].id ? null : nodes[3].id)} ref={dzRef} sev={severity[nodes[3].id]} />
            
            {/* Line GTM to LTM */}
            <div
              className={`qc-line qc-line--h ${severity['gtm-ltm'] >= 0 ? 'is-animated' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => { setIvatAnchor('ltm'); setExpandedId(expandedId === 'ivat' ? null : 'ivat'); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIvatAnchor('ltm');
                  setExpandedId(expandedId === 'ivat' ? null : 'ivat');
                }
              }}
              aria-label="Show IVAT data source"
              title="Show IVAT data source"
              style={{ background: '#2f3b52', ['--sev-color' as any]: getLineColor(severity['gtm-ltm']) }}
            />
            <FlowNode node={nodes[4]} onClick={() => setExpandedId(expandedId === nodes[4].id ? null : nodes[4].id)} ref={dz2Ref} sev={severity[nodes[4].id]} />

            {/* Line LTM to APPS - Removed */}
          </div>
          
          {/* Vertical line from LTM to DMZ FW */}
          <div className="qc-ltm-dmz-line">
            <div className="qc-ltm-dmz-line__content"></div>
          </div>
          
          {/* DMZ FW Node */}
          <div className="qc-dmz-row">
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[5]} 
              ref={dmzFwRef} 
              onClick={() => setExpandedId(expandedId === nodes[5].id ? null : nodes[5].id)}
              sev={severity[nodes[5].id]} 
            />
            {/* Line DMZ FW to Core Switch */}
            <div
              className={`qc-line qc-line--h ${severity['dmz_fw-core_switch'] >= 0 ? 'is-animated' : ''}`}
              role="button"
              tabIndex={0}
              onClick={onMainLineClick}
              onKeyDown={onMainLineKeyDown}
              style={{ background: '#2f3b52', ['--sev-color' as any]: getLineColor(severity['dmz_fw-core_switch']) }}
            />
            <FlowNode 
              node={nodes[6]} 
              ref={coreSwitchRef} 
              onClick={() => setExpandedId(expandedId === nodes[6].id ? null : nodes[6].id)}
              sev={severity[nodes[6].id]} 
            />
          </div>
          
          {/* Vertical line from Core Switch to Distribution Switch */}
          <div className="qc-core-dist-line">
            <div className="qc-core-dist-line__content"></div>
          </div>
          
          {/* DC LTM and Distribution Switch Row */}
          <div className="qc-dist-row">
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[7]} 
              ref={dcLtmRef} 
              onClick={() => setExpandedId(expandedId === nodes[7].id ? null : nodes[7].id)}
              sev={severity[nodes[7].id]} 
            />
            {/* Line DC LTM to Distribution Switch */}
            <div
              className={`qc-line qc-line--h qc-line--dc-ltm ${severity['dc_ltm-distribution_switch'] >= 0 ? 'is-animated' : ''}`}
              role="button"
              tabIndex={0}
              onClick={onMainLineClick}
              onKeyDown={onMainLineKeyDown}
              style={{ background: '#2f3b52', ['--sev-color' as any]: getLineColor(severity['dc_ltm-distribution_switch']) }}
            />
            <FlowNode 
              node={nodes[8]} 
              ref={distributionSwitchRef} 
              onClick={() => setExpandedId(expandedId === nodes[8].id ? null : nodes[8].id)}
              sev={severity[nodes[8].id]} 
            />
          </div>
          
          {/* Line Bus - Horizontal line from Distribution Switch to Border Switch 2 */}
          <div className="qc-line-bus">
            <div
              className={`qc-line-bus__content ${severity['distribution_switch-border_switch_2'] >= 0 ? 'is-animated' : ''}`}
              role="button"
              tabIndex={0}
              onClick={onMainLineClick}
              onKeyDown={onMainLineKeyDown}
              style={{ background: '#2f3b52', ['--sev-color' as any]: getLineColor(severity['distribution_switch-border_switch_2']) }}
            />
          </div>
          
          {/* Border Switch 2 Node */}
          <div className="qc-border-switch-2-row">
            {/* <div className="qc-spacer" /> */}
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[9]} 
              ref={borderSwitch2Ref} 
              onClick={() => setExpandedId(expandedId === nodes[9].id ? null : nodes[9].id)}
              sev={severity[nodes[9].id]} 
            />
            {/* Line Border Switch 2 to FW Gajah Mada */}
            <div
              className={`qc-line qc-line--h ${severity['border_switch_2-fw_gajah_mada'] >= 0 ? 'is-animated' : ''}`}
              role="button"
              tabIndex={0}
              onClick={onMainLineClick}
              onKeyDown={onMainLineKeyDown}
              style={{ background: '#2f3b52', ['--sev-color' as any]: getLineColor(severity['border_switch_2-fw_gajah_mada']) }}
            />
            <FlowNode 
              node={nodes[10]} 
              ref={fwGajahMadaRef} 
              onClick={() => setExpandedId(expandedId === nodes[10].id ? null : nodes[10].id)}
              sev={severity[nodes[10].id]} 
            />
          </div>
          
          {/* Border Switch3 Node with Custom CSS */}
          <div className="qc-border-switch-3-row">
            <FlowNode 
              node={nodes[11]} 
              ref={borderSwitch3Ref} 
              onClick={() => setExpandedId(expandedId === nodes[11].id ? null : nodes[11].id)}
              sev={severity[nodes[11].id]} 
            />
          </div>
          
          {/* Vertical line from Border Switch3 to Spine Switch3 */}
          <div className="qc-border3-spine3-line">
            <div className="qc-border3-spine3-line__content"></div>
          </div>
          
          {/* Spine Switch3 Node with Custom CSS */}
          <div className="qc-spine-switch-3-row">
            <FlowNode 
              node={nodes[12]} 
              ref={spineSwitch3Ref} 
              onClick={() => setExpandedId(expandedId === nodes[12].id ? null : nodes[12].id)}
              sev={severity[nodes[12].id]} 
            />
          </div>

          {/* Vertical line from Spine Switch3 to Leaf Switch3 */}
          <div className="qc-spine3-leaf3-line">
            <div className="qc-spine3-leaf3-line__content"></div>
          </div>

          {/* Leaf Switch3 Node with Custom CSS */}
          <div className="qc-leaf-switch-3-row">
            <FlowNode 
              node={nodes[13]} 
              ref={leafSwitch3Ref} 
              onClick={() => setExpandedId(expandedId === nodes[13].id ? null : nodes[13].id)}
              sev={severity[nodes[13].id]} 
            />
          </div>

          {/* Horizontal line from Spine Switch3 to Service Switch */}
          <div className="qc-spine3-service-line">
            <div className="qc-spine3-service-line__content"></div>
          </div>

          {/* Service Switch Node with Custom CSS */}
          <div className="qc-service-switch-row">
            <FlowNode 
              node={nodes[14]} 
              ref={serviceSwitchRef} 
              onClick={() => setExpandedId(expandedId === nodes[14].id ? null : nodes[14].id)}
              sev={severity[nodes[14].id]} 
            />
          </div>

          {/* Vertical line from Service Switch to NS FW (Non SSLO) */}
          <div className="qc-service-ns-line">
            <div className="qc-service-ns-line__content"></div>
          </div>

          {/* NS FW (Non SSLO) Node with Custom CSS */}
          <div className="qc-ns-fw-row">
            <FlowNode 
              node={nodes[15]} 
              ref={nsFwRef} 
              onClick={() => setExpandedId(expandedId === nodes[15].id ? null : nodes[15].id)}
              sev={severity[nodes[15].id]} 
            />
          </div>
          
          {/* Vertical line from Distribution Switch to CO FW */}
          <div className="qc-dist-co-line">
            <div className="qc-dist-co-line__content"></div>
          </div>
          
          {/* CO FW Node */}
          <div className="qc-co-fw-row">
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[16]} 
              ref={coFwRef} 
              onClick={() => setExpandedId(expandedId === nodes[16].id ? null : nodes[16].id)}
              sev={severity[nodes[16].id]} 
            />
          </div>
          
          {/* Vertical line from CO FW to Access Switch */}
          <div className="qc-co-access-line">
            <div className="qc-co-access-line__content"></div>
          </div>
          
          {/* Access Switch Node */}
          <div className="qc-access-row">
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[17]} 
              ref={accessSwitchRef} 
              onClick={() => setExpandedId(expandedId === nodes[17].id ? null : nodes[17].id)}
              sev={severity[nodes[17].id]} 
            />
          </div>
          
          {/* Vertical line from Access Switch to TOR Switch */}
          <div className="qc-access-tor-line">
            <div className="qc-access-tor-line__content"></div>
          </div>
          
          {/* TOR Switch Node */}
          <div className="qc-tor-row">
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[23]} 
              ref={torSwitchRef} 
              onClick={() => setExpandedId(expandedId === nodes[23].id ? null : nodes[23].id)}
              sev={severity[nodes[23].id]} 
            />
          </div>
          
          {/* Horizontal line from Access Switch to Border Switch */}
          <div className="qc-access-border-line">
            <div
              className={`qc-line qc-line--h qc-line--access-border ${severity['access_switch-border_switch'] >= 0 ? 'is-animated' : ''}`}
              role="button"
              tabIndex={0}
              onClick={onMainLineClick}
              onKeyDown={onMainLineKeyDown}
              style={{ background: '#2f3b52', ['--sev-color' as any]: getLineColor(severity['access_switch-border_switch']) }}
            />
          </div>
          
          {/* Border Switch Node */}
          <div className="qc-border-row">
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[18]} 
              ref={borderSwitchRef} 
              onClick={() => setExpandedId(expandedId === nodes[18].id ? null : nodes[18].id)}
              sev={severity[nodes[18].id]} 
            />
          </div>
          
          {/* Vertical line from Border Switch to Spine Switch2 */}
          <div className="qc-border-spine2-line">
            <div className="qc-border-spine2-line__content"></div>
          </div>
          
          {/* Spine Switch2 Node */}
          <div className="qc-spine2-row">
 
            <FlowNode 
              node={nodes[19]} 
              ref={spineSwitch2Ref} 
              onClick={() => setExpandedId(expandedId === nodes[19].id ? null : nodes[19].id)}
              sev={severity[nodes[19].id]} 
            />
          </div>
          
          {/* Vertical line from Spine Switch2 to Leaf Switch2 */}
          <div className="qc-spine2-leaf2-line">
            <div className="qc-spine2-leaf2-line__content"></div>
          </div>
          
          {/* Leaf Switch2 Node */}
          <div className="qc-leaf2-row">
            <FlowNode 
              node={nodes[20]} 
              ref={leafSwitch2Ref} 
              onClick={() => setExpandedId(expandedId === nodes[20].id ? null : nodes[20].id)}
              sev={severity[nodes[20].id]} 
            />
          </div>
          
          {/* Vertical line from Border Switch to Spine Switch */}
          <div className="qc-border-spine-line">
            <div className="qc-border-spine-line__content"></div>
          </div>
          
          {/* Spine Switch Node */}
          <div className="qc-spine-row">
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[21]} 
              ref={spineSwitchRef} 
              onClick={() => setExpandedId(expandedId === nodes[21].id ? null : nodes[21].id)}
              sev={severity[nodes[21].id]} 
            />
          </div>
          
          {/* Vertical line from Spine Switch to Leaf Switch */}
          <div className="qc-spine-leaf-line">
            <div className="qc-spine-leaf-line__content"></div>
          </div>
          
          {/* Leaf Switch Node */}
          <div className="qc-leaf-row">
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <div className="qc-spacer" />
            <FlowNode 
              node={nodes[22]} 
              ref={leafSwitchRef} 
              onClick={() => setExpandedId(expandedId === nodes[22].id ? null : nodes[22].id)}
              sev={severity[nodes[22].id]} 
            />
          </div>
        </div>

        <div className="qc-branches">
          {branchesContent}
        </div>
        {expandedId === 'gtm' && expandPosDZ && (
          <div className="qc-expand qc-expand--side" style={{ top: expandPosDZ.top, left: expandPosDZ.left }}>
            <div className="qc-expand__header">
              <div className="qc-expand__title">RGN-IN-GT1&2</div>
              <button className="qc-expand__btn" onClick={() => setExpandedId(null)}>Collapse</button>
            </div>
            <div className="qc-expand__grid" style={{ gridTemplateColumns: `repeat(${(nodes.find(n => n.id === 'gtm')?.children?.length) ?? 1}, 1fr)` }}>
              {nodes.find(n => n.id === 'gtm')?.children?.map((c, index) => (
                <div key={c.id} className="qc-expand__item">
                  <FlowNode 
                    node={{
                      id: c.id,
                      label: c.label,
                      
                      icon: "/assets/dashboard/overview/node-icon-apps.svg"
                    }}
                    sev={severity[c.id]}
                  />
                  {String(c.ip)
                    .split(/\n+/)
                    .map(ip => ip.trim())
                    .filter(Boolean)
                    .map((ip, idx) => (
                      <div key={idx} className="qc-expand__chip">{ip}</div>
                    ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {expandedId === 'gtm-ltm' && expandPosGtmLtm && (
          <div className="qc-expand qc-expand--side" style={{ top: expandPosGtmLtm.top, left: expandPosGtmLtm.left }}>
            <div className="qc-expand__header">
              <div className="qc-expand__title">Line: GTM → LTM</div>
              <button className="qc-expand__btn" onClick={() => setExpandedId(null)}>Collapse</button>
            </div>
            <div className="qc-surround" style={{ paddingTop: 0 }}>
              {gtmLtmLoading && <div className="qc-surround__loading">Loading...</div>}
              {gtmLtmError && <div className="qc-surround__error">{gtmLtmError}</div>}
              {!gtmLtmLoading && !gtmLtmError && (
                <div className="qc-surround__grid" style={{ gridTemplateColumns: `repeat(${Math.min(3, Math.max(1, gtmLtmItems.length))}, 1fr)` }}>
                  {gtmLtmItems.map((it, idx) => (
                    <div key={idx} className={`qc-surround__item qc-sev-${Number(it.severity ?? 0)}`}>
                      <div className="qc-surround__label">{it.identifier_name || it.identifier || ''}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {expandedId === 'ltm' && expandPos && (
          <div className="qc-expand qc-expand--side" style={{ top: expandPos.top, left: expandPos.left }}>
            <div className="qc-expand__header">
              <div className="qc-expand__title">RGN-DZ-LT1&2</div>
              <button className="qc-expand__btn" onClick={() => setExpandedId(null)}>Collapse</button>
            </div>
            <div className="qc-surround" style={{ paddingTop: 0 }}>
              {ltmLoading && <div className="qc-surround__loading">Loading...</div>}
              {ltmError && <div className="qc-surround__error">{ltmError}</div>}
              {!ltmLoading && !ltmError && (
                <div className="qc-surround__grid" style={{ gridTemplateColumns: `repeat(${Math.min(3, Math.max(1, ltmItems.length))}, 1fr)` }}>
                  {ltmItems.map((it, idx) => (
                    <div key={idx} className={`qc-surround__item qc-sev-${Number(it.severity ?? 0)}`}>
                      <div className="qc-surround__label">{it.identifier_name || it.identifier || ''}</div>
                      {/* <div className="qc-surround__ip">{it.identifier}</div> */}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {expandedId === 'qcash_internet_module' && expandPosRGN && (
          <div className="qc-expand qc-expand--side" style={{ top: expandPosRGN.top, left: expandPosRGN.left }}>
            <div className="qc-expand__header">
              <div className="qc-expand__title">Internet Module RGN - ISP Providers</div>
              <button className="qc-expand__btn" onClick={() => setExpandedId(null)}>Collapse</button>
            </div>
            <div className="qc-surround" style={{ paddingTop: 0 }}>
              {internetLoading && <div className="qc-surround__loading">Loading...</div>}
              {internetError && <div className="qc-surround__error">{internetError}</div>}
              {!internetLoading && !internetError && (
                <div className="qc-surround__grid" style={{ gridTemplateColumns: `repeat(${Math.min(3, Math.max(1, internetItems.length))}, 1fr)` }}>
                  {internetItems.map((it, idx) => (
                    <div key={idx} className={`qc-surround__item qc-sev-${Number(it.severity ?? 0)}`}>
                      <div className="qc-surround__label">{it.identifier_name || it.identifier || ''}</div>
                      <div className="qc-surround__ip">{it.identifier}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {expandedId === 'ivat' && expandPosIVAT && (
          <div className="qc-expand qc-expand--side" style={{ top: expandPosIVAT.top, left: expandPosIVAT.left }}>
            <div className="qc-expand__header">
              <button className="qc-expand__btn" onClick={() => setExpandedId(null)}>Collapse</button>
            </div>
            
            {ivatAnchor === 'gtm' ? (
              <div className="qc-ivat">
                <div className="qc-ivat__grid">
                  <FlowNode
                    node={{
                      id: "psc-in-as-53",
                      label: "PSC-IN-AS 2& 3\neth 1/53",
                      
                      icon: ""
                    }}
                    variant="box"
                    sev={1}
                  />
                  <FlowNode
                    node={{
                      id: "psc-in-as-54", 
                      label: "PSC-IN-AS 2& 3\neth 1/54",
                      
                      icon: ""
                    }}
                    variant="box"
                    sev={1}
                  />
                  <FlowNode
                    node={{
                      id: "rgn-dz-lb-23",
                      label: "RGN-DZ-LB 1&2\n2.3", 
                      
                      icon: ""
                    }}
                    variant="box"
                    sev={1}
                  />
                  <FlowNode
                    node={{
                      id: "rgn-dz-lb-24",
                      label: "RGN-DZ-LB 1&2\n2.4",
                       
                      icon: ""
                    }}
                    variant="box"
                    sev={1}
                  />
                </div>
                
                {/* SVG yang disederhanakan */}
                <svg className="qc-ivat__svg" viewBox="0 0 2 2" style={{
                  position: 'absolute',
                  top: '0',
                  left: '0', 
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                  zIndex: 1
                }}>
                  <defs>
                    <marker id="arrow-white" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                      <polygon points="0,0 5,2.5 0,5" fill="#ffffff" stroke="#ffffff"/>
                    </marker>
                  </defs>
                  
                  {/* Lines with white arrows */}
                  <line x1="0.5" y1="0.7" x2="0.5" y2="1.3" stroke="#ffffff" strokeWidth="0.02" markerEnd="url(#arrow-white)"/>
                  <line x1="1.5" y1="0.7" x2="1.5" y2="1.3" stroke="#ffffff" strokeWidth="0.02" markerEnd="url(#arrow-white)"/>
                  <line x1="0.5" y1="0.7" x2="1.5" y2="1.3" stroke="#ffffff" strokeWidth="0.02" markerEnd="url(#arrow-white)"/>
                  <line x1="1.5" y1="0.7" x2="0.5" y2="1.3" stroke="#ffffff" strokeWidth="0.02" markerEnd="url(#arrow-white)"/>
                </svg>
              </div>
            ) : ivatAnchor === 'ltm' ? (
                <div className="qc-gtm-ltm-vertical">
                  {/* 1. Arrow top menempel dengan container */}
                  <div className="qc-arrow-section-top">
                    <div className="qc-arrow-down"></div>
                    <div className="qc-arrow-up"></div>
                  </div>
                  
                  {/* 2. RGN pertama dengan 4 eth (semua di dalam) */}
                  <div className="qc-device-container-main">
                    {/* Top ports di dalam container */}
                    <div className="qc-top-ports">
                      <FlowNode 
                        node={{ id: "eth-1-5", label: "eth 1/5",  icon: "" }}
                        variant="box" sev={1}
                      />
                      <FlowNode 
                        node={{ id: "eth-1-7", label: "eth 1/7",  icon: "" }}
                        variant="box" sev={1}
                      />
                    </div>
                    
                    {/* Middle section dengan side ports dan label */}
                    <div className="qc-middle-section">
                      <div className="qc-left-port">
                        <FlowNode 
                          node={{ id: "eth-1-49", label: "eth 1/49",  icon: "" }}
                          variant="box" sev={1}
                        />
                      </div>
                      
                      <div className="qc-device-title">RGN-DC-AS13&14</div>
                      
                      <div className="qc-right-port">
                        <FlowNode 
                          node={{ id: "eth-1-50", label: "eth 1/50",  icon: "" }}
                          variant="box" sev={1}
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* 3. Arrow tengah menempel dengan kedua container */}
                  <div className="qc-arrow-section-middle">
                    <div className="qc-arrow-down"></div>
                    <div className="qc-arrow-up"></div>
                  </div>
                  
                  {/* 4. RGN kedua dengan 1 eth */}
                  <div className="qc-device-container-small">
                    {/* Top port */}
                    <div className="qc-single-port">
                      <FlowNode 
                        node={{ id: "eth-1-16", label: "eth 1/16",  icon: "" }}
                        variant="box" sev={1}
                      />
                    </div>
                    
                    <div className="qc-device-title">RGN-DZ-FW1&2</div>
                  </div>
                </div>
            ) : (
              <div className="qc-expand__grid" style={{ gridTemplateColumns: 'repeat(1, 1fr)' }}>
                <div className="qc-expand__item">
                  <div className="qc-expand__icon"><img src="/assets/dashboard/overview/node-icon-ivat.svg" /></div>
                  <div className="qc-expand__label">Inbound Validation & Anti Fraud</div>
                </div>
              </div>
            )}
          </div>
        )}
        {expandedId === 'monitor' && expandPosMonitor && (
          <div className="qc-expand qc-expand--side" style={{ top: expandPosMonitor.top, left: expandPosMonitor.left }}>
            <div className="qc-expand__header">
              <div className="qc-expand__title">LTM → APPS Network Topology</div>
              <button className="qc-expand__btn" onClick={() => setExpandedId(null)}>Collapse</button>
            </div>
            
            <div className="qc-monitor-vertical">
              {/* Arrow from external */}
              <div className="qc-arrow-section-top">
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-up"></div>
              </div>
              
              {/* 1. RGN-DC-AS13&14 */}
              <div className="qc-network-container">
                <div className="qc-top-ports">
                  <FlowNode node={{ id: "as-eth-1-5", label: "eth 1/5",  icon: "" }} variant="box" sev={1} />
                  <FlowNode node={{ id: "as-eth-1-7", label: "eth 1/7",  icon: "" }} variant="box" sev={1} />
                </div>
                <div className="qc-middle-section">
                  <FlowNode node={{ id: "as-eth-1-49", label: "eth 1/49",  icon: "" }} variant="box" sev={1} />
                  <div className="qc-device-title">RGN-DC-AS13&14</div>
                  <FlowNode node={{ id: "as-eth-1-50", label: "eth 1/50",  icon: "" }} variant="box" sev={1} />
                </div>
              </div>
              
              {/* Arrow */}
              <div className="qc-arrow-section-middle">
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-up"></div>
              </div>
              
              {/* 2. RGN-DZ-FW1&2 */}
              <div className="qc-network-container-small">
                <div className="qc-single-port">
                  <FlowNode node={{ id: "fw-eth-1-16", label: "eth 1/16",  icon: "" }} variant="box" sev={1} />
                </div>
                <div className="qc-device-title">RGN-DZ-FW1&2</div>
                <div className="qc-single-port">
                  <FlowNode node={{ id: "fw-eth-1-15", label: "eth 1/15",  icon: "" }} variant="box" sev={1} />
                </div>
              </div>
              
              {/* Arrow */}
              <div className="qc-arrow-section-middle">
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-up"></div>
              </div>
              
              {/* 3. RGN-DC-CS3&4 */}
              <div className="qc-network-container-small">
                <div className="qc-single-port">
                  <FlowNode node={{ id: "cs-eth-1-15", label: "eth 1/15",  icon: "" }} variant="box" sev={1} />
                </div>
                <div className="qc-device-title">RGN-DC-CS3&4</div>
                <div className="qc-bottom-ports">
                  <FlowNode node={{ id: "cs-eth-1-7", label: "eth 1/7",  icon: "" }} variant="box" sev={1} />
                  <FlowNode node={{ id: "cs-eth-1-8", label: "eth 1/8",  icon: "" }} variant="box" sev={1} />
                </div>
              </div>
              
              {/* Arrow */}
              <div className="qc-arrow-section-middle">
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-up"></div>
              </div>
              
              {/* 4. Dual RGN-DC-BS3&4 dengan koneksi horizontal */}
              <div className="qc-bs-horizontal-section">
                {/* BS dengan ethernet */}
                <div className="qc-network-container-bs">
                  <div className="qc-top-ports">
                    <FlowNode node={{ id: "bs-eth-1-49", label: "eth 1/49",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "bs-eth-1-50", label: "eth 1/50",  icon: "" }} variant="box" sev={1} />
                  </div>
                  
                  <div className="qc-middle-section">
                    <FlowNode node={{ id: "bs-eth-1-53", label: "eth 1/53",  icon: "" }} variant="box" sev={1} />
                    <div className="qc-device-title">RGN-DC-BS3&4</div>
                    <FlowNode node={{ id: "bs-eth-1-43", label: "eth 1/43",  icon: "" }} variant="box" sev={1} />
                  </div>
                  
                  <div className="qc-bottom-ports">
                    <FlowNode node={{ id: "bs-bottom-1-43", label: "eth 1/43",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "bs-bottom-1-44", label: "eth 1/44",  icon: "" }} variant="box" sev={1} />
                  </div>
                </div>
                
                {/* Horizontal arrows bidirectional */}
                <div className="qc-horizontal-arrows">
                  <div className="qc-arrow-right"></div>
                  <div className="qc-arrow-left"></div>
                </div>
                
                {/* BS dengan port */}
                <div className="qc-network-container-bs-port">
                  <div className="qc-top-ports">
                    <FlowNode node={{ id: "bs-port-15-top", label: "port 15",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "bs-port-16-top", label: "port 16",  icon: "" }} variant="box" sev={1} />
                  </div>
                  
                  <div className="qc-device-title">RGN-DC-BS3&4</div>
                  
                  <div className="qc-bottom-ports">
                    <FlowNode node={{ id: "bs-port-15-bottom", label: "port 15",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "bs-port-16-bottom", label: "port 16",  icon: "" }} variant="box" sev={1} />
                  </div>
                </div>
              </div>
              
              {/* Arrow dari BS utama */}
              <div className="qc-arrow-section-middle">
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-up"></div>
              </div>
              
              {/* 5. RGN-DC-SP3&4 */}
              <div className="qc-network-container">
                <div className="qc-top-ports">
                  <FlowNode node={{ id: "sp-eth-14-43", label: "eth 14/43",  icon: "" }} variant="box" sev={1} />
                  <FlowNode node={{ id: "sp-eth-14-52", label: "eth 14/52",  icon: "" }} variant="box" sev={1} />
                </div>
                <div className="qc-device-title">RGN-DC-SP3&4</div>
                <div className="qc-sp-bottom-grid">
                  <FlowNode node={{ id: "sp-eth-1-5", label: "eth 1/5",  icon: "" }} variant="box" sev={1} />
                  <FlowNode node={{ id: "sp-eth-2-5", label: "eth 2/5",  icon: "" }} variant="box" sev={1} />
                  <FlowNode node={{ id: "sp-eth-1-10", label: "eth 1/10",  icon: "" }} variant="box" sev={1} />
                  <FlowNode node={{ id: "sp-eth-1-11", label: "eth 1/11",  icon: "" }} variant="box" sev={1} />
                  <FlowNode node={{ id: "sp-eth-2-10", label: "eth 2/10",  icon: "" }} variant="box" sev={1} />
                  <FlowNode node={{ id: "sp-eth-2-11", label: "eth 2/11",  icon: "" }} variant="box" sev={1} />
                </div>
              </div>
              
              {/* Arrow dari SP3&4 ke 3 RGN */}
              <div className="qc-arrow-section-to-triple">
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-down"></div>
              </div>
              
              {/* 6. Three RGN dalam container horizontal */}
              <div className="qc-triple-rgn-container">
                <div className="qc-network-container-leaf">
                  <div className="qc-leaf-top-ports">
                    <FlowNode node={{ id: "leaf1-1-97", label: "eth 1/97",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf1-1-98", label: "eth 1/98",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf1-1-99", label: "eth 1/99",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf1-1-100", label: "eth 1/100",  icon: "" }} variant="box" sev={1} />
                  </div>
                  <div className="qc-device-title">RGN-DC-CS3&4</div>
                  <div className="qc-single-port">
                    <FlowNode node={{ id: "leaf1-1-57", label: "eth 1/57",  icon: "" }} variant="box" sev={1} />
                  </div>
                </div>
                
                <div className="qc-network-container-leaf">
                  <div className="qc-leaf-top-ports">
                    <FlowNode node={{ id: "leaf2-1-97", label: "eth 1/97",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf2-1-98", label: "eth 1/98",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf2-1-99", label: "eth 1/99",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf2-1-100", label: "eth 1/100",  icon: "" }} variant="box" sev={1} />
                  </div>
                  <div className="qc-device-title">RGN-DC-CS3&4</div>
                  <div className="qc-single-port">
                    <FlowNode node={{ id: "leaf2-1-53", label: "eth 1/53",  icon: "" }} variant="box" sev={1} />
                  </div>
                </div>
                
                <div className="qc-network-container-leaf">
                  <div className="qc-leaf-top-ports">
                    <FlowNode node={{ id: "leaf3-1-97", label: "eth 1/97",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf3-1-98", label: "eth 1/98",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf3-1-99", label: "eth 1/99",  icon: "" }} variant="box" sev={1} />
                    <FlowNode node={{ id: "leaf3-1-100", label: "eth 1/100",  icon: "" }} variant="box" sev={1} />
                  </div>
                  <div className="qc-device-title">RGN-DC-CS3&4</div>
                  <div className="qc-single-port">
                    <FlowNode node={{ id: "leaf3-1-57", label: "eth 1/57",  icon: "" }} variant="box" sev={1} />
                  </div>
                </div>
              </div>
              
              {/* Final arrows dari setiap RGN */}
              <div className="qc-arrow-section-final">
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-down"></div>
                <div className="qc-arrow-down"></div>
              </div>
            </div>
          </div>
        )}
        </div>

        <ProblemBreakdownPanel items={problemItems as any} useLatestAlerts={latestAlerts.length > 0} />
      </div>
    </div>
  );
}
