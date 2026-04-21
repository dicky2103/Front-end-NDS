import { get } from "@/common/api";
import { AuditDataFilter } from "@/common/api/type";

// Define the structure of an AuditData item received from the backend
export interface AuditData {
  timestamp: number; // Unix timestamp
  application: string;
  ip_address: string;
  status: string;
  os_type_and_version: string;
  rule_passed: string;
  rule_failed: string;
  score: number;
  audit_status: string;
  audit_time: string; // ISO string or similar from Go time.Time
}

interface GetAuditDataResponse {
  data: AuditData[];
  totalRows: number; // Assuming backend will also return total rows for pagination
}

export const getAuditData = async (filter: AuditDataFilter): Promise<GetAuditDataResponse> => {
  const response = await get<GetAuditDataResponse>("audit/data", {
    withAuth: true,
    queries: {
      application: filter.application || undefined,
      start_time: filter.start_time || undefined,
      end_time: filter.end_time || undefined,
    },
  });

  return {
    data: response.data?.data || [],
    totalRows: response.data?.totalRows || 0,
  };
};
