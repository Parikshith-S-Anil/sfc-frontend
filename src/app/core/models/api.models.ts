export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  message?: string | null;
  errors?: Record<string, string[]> | null;
  traceId?: string | null;
  timestamp: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
