export interface ApiResponse<T> {
  data: T | null
  status: number
  message: string
  valid: boolean
}

export interface PaginatedResponse {
  rows: { [key: string]: any }[];
  page: number;
  total_rows: number;
  total_pages: number;
  total_anomaly?: number;
  columns: { title: string; key: string }[];
  highlights?: string[][];
}

export interface ErrorResponse extends Error {
  status: number
  message: string
}

export interface AuditDataFilter {
  application?: string;
  start_time?: number; // Unix timestamp
  end_time?: number; // Unix timestamp
}
