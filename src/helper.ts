import { format } from 'date-fns'

import { PREDEFINED_TIME_RANGES, TAB_DATA_SOURCE } from './constants'

export const validDataSource = (dataSource: string) => {
  return TAB_DATA_SOURCE.some(
    (ds) =>
      ds.children &&
      ds.children.some(
        (child) =>
          (child.namespace && child.namespace === dataSource) || // First-level child
          (child.children && child.children.some((subChild) => subChild.namespace === dataSource)) // Second-level child
      )
  )
}

// Regular expression to match a custom time range like "YYYY-MM-DD HH:MM:SS - YYYY-MM-DD HH:MM:SS"
const customTimeRangeRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} - \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
export const validTimeRange = (timeRange: string) => {
  // Check if timeRange is a key in PREDEFINED_TIME_RANGES
  if (Object.keys(PREDEFINED_TIME_RANGES).includes(timeRange)) {
    return true
  }

  // Check if timeRange matches the custom time range format
  return customTimeRangeRegex.test(timeRange)
}

export const formatWithDotsAndComma = (number: number) => {
  // Separate the integer and decimal parts
  let [integerPart, decimalPart] = number.toString().split('.')

  // Add dots as thousand separators to the integer part
  integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  // Rejoin with a comma as the decimal separator, if there is a decimal part
  return decimalPart ? `${integerPart},${decimalPart}` : integerPart
}

export const toFixed = (value: number, fixed: number) => {
  const regex = new RegExp(`^-?\\d+(?:\\.\\d{0,${fixed}})?`)
  const matches = value.toString().match(regex)
  return matches ? matches[0] : value
}

export const formatNumberWithCommas = (value: number, decimals: number = 2): string => {
  // Check if the number is an integer
  if (Number.isInteger(value)) {
    // If it's an integer, format it without decimals
    return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  }

  // Otherwise, format with decimals
  const fixedNumber = toFixed(value, decimals)

  // Split the number into integer and decimal parts
  const [integerPart, decimalPart] = fixedNumber.toString().split('.')

  // Format the integer part with periods for thousands
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  // Return the combined formatted integer and decimal part
  return `${formattedInteger},${decimalPart}`
}

export const formatRupiah = (value: number) => {
  return `Rp. ${value.toLocaleString('id-ID')}`
}

const toMiliseconds = 1000 * 60
const defaultTimeRanges: Record<string, number> = {
  'Last 1 minutes': 1,
  'Last 3 minutes': 3,
  'Last 5 minutes': 5,
  'Last 10 minutes': 10,
  'Last 15 minutes': 15,
  'Last 30 minutes': 30,
  'Last 1 hours': 60,
  'Last 3 hours': 180,
}
export const handleStartEnd = (time: string) => {
  const timeSplit = time.split(' - ')

  let startTime: string | Date
  let endTime: string | Date

  if (timeSplit.length > 1) {
    startTime = timeSplit?.[0]
    endTime = timeSplit?.[1]
  } else {
    startTime = format(new Date(new Date().getTime() - toMiliseconds * defaultTimeRanges[time]), 'yyyy-MM-dd HH:mm:ss')
    endTime = format(new Date(), 'yyyy-MM-dd HH:mm:ss')
  }

  return { startTime, endTime }
}

export const formatUnixTimestampToDateTime = (unixTimestamp: number): string => {
  // Convert Unix timestamp (seconds) to milliseconds
  const date = new Date(unixTimestamp * 1000);
  return format(date, 'yyyy-MM-dd HH:mm:ss');
}

// -----------------------------
// QCash Flow Tree helpers
// -----------------------------
export const formatWIB = (d: Date) => {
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

export async function fetchQcashFlowTree(apiBase: string, start: Date, end: Date) {
  const base = (apiBase || '').replace(/\/$/, '');
  const url = `${base}/v1/overview/qcash-flow-tree-new?start_time=${encodeURIComponent(formatWIB(start))}&end_time=${encodeURIComponent(formatWIB(end))}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return Array.isArray(json?.data) ? json.data : (Array.isArray(json) ? json : []);
}

// Fetch detail list for a specific component, e.g. 'surrounding', 'edb', 'redis'
export async function fetchQcashFlowTreeDetail(apiBase: string, component: string, start: Date, end: Date) {
  const base = (apiBase || '').replace(/\/$/, '');
  const url = `${base}/v1/overview/qcash-flow-tree-new/${encodeURIComponent(component)}?start_time=${encodeURIComponent(formatWIB(start))}&end_time=${encodeURIComponent(formatWIB(end))}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  // Return entire response object to preserve fields like 'detail'
  return json;
}

// Utility untuk mengambil severity dari array response berdasarkan componentType/name
export function pickSeverity(items: any[], componentType: string, componentName: string): number | null {
  const it = items.find((x) =>
    (x.component_type ?? x.componentType ?? x.ComponentType) === componentType &&
    (x.component_name ?? x.componentName ?? x.ComponentName) === componentName
  );
  if (!it) return null;
  const sev = Number(it.severity ?? it.Severity);
  return Number.isNaN(sev) ? null : sev;
}

// Fetch latest alerts for QCash application
export async function fetchLatestAlertsQcash(apiBase: string, start: Date, end: Date) {
  const base = (apiBase || '').replace(/\/$/, '');
  const url = `${base}/v1/latest-alert/qcash?start_time=${encodeURIComponent(formatWIB(start))}&end_time=${encodeURIComponent(formatWIB(end))}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return Array.isArray(json?.data) ? json.data : (Array.isArray(json) ? json : []);
}

// Convert severity string to number for display
export function convertSeverityToNumber(severity: string): number {
  switch (severity.toLowerCase()) {
    case 'very_high':
    case 'critical':
      return 3;
    case 'high':
      return 2;
    case 'medium':
      return 1;
    case 'low':
      return 0;
    default:
      // Try to parse as number if it's already a number string
      const num = parseInt(severity);
      return isNaN(num) ? 0 : num;
  }
}