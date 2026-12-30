import { getApiBaseUrl } from "@/shared/config";

export interface DatabaseHealth {
  configured: boolean;
  reachable: boolean;
  schemaReady: boolean;
  tableCount: number;
  tables: string[];
  message: string;
}

export interface HealthResponse {
  status: "ok";
  service: "boutstats-backend";
  database: DatabaseHealth;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/health`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Backend returned HTTP ${response.status}`);
  }
  return (await response.json()) as HealthResponse;
}
