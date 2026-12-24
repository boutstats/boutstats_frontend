export type RunStatus = "idle" | "running" | "completed" | "failed" | "stopped";

export interface StoredBout {
  boutId: string;
  tournament: string;
  eventDate: string | null;
  athleteA: string;
  clubA: string | null;
  athleteB: string;
  clubB: string | null;
  winner: string;
  method: string | null;
  weightClass: string | null;
  version: number;
}

export interface IncompleteRecord {
  boutId: string | null;
  missingFields: string[];
  pageUrl: string;
}

export interface AmbiguousRecord {
  boutId: string | null;
  athleteName: string;
  reason: string;
  clubs: string[];
}

export interface CrawlError {
  url: string;
  kind: string;
  message: string;
  statusCode?: number;
}

export interface SyntheticRunSnapshot {
  dataKind: "synthetic-test-data";
  label: "Synthetic Test Data";
  status: RunStatus;
  library: string;
  processedCount: number;
  storedCount: number;
  inserted: number;
  duplicates: number;
  corrections: number;
  records: StoredBout[];
  incomplete: IncompleteRecord[];
  ambiguous: AmbiguousRecord[];
  errors: CrawlError[];
  notes: string[];
  startedAt: string | null;
  finishedAt: string | null;
}

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";
}

export async function fetchLatestRun(): Promise<SyntheticRunSnapshot> {
  const response = await fetch(`${getApiBaseUrl()}/api/synthetic-runs/latest`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Backend returned HTTP ${response.status}`);
  }
  return (await response.json()) as SyntheticRunSnapshot;
}

export async function startSyntheticRun(): Promise<SyntheticRunSnapshot> {
  const response = await fetch(`${getApiBaseUrl()}/api/synthetic-runs`, {
    method: "POST",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Backend returned HTTP ${response.status}`);
  }
  return (await response.json()) as SyntheticRunSnapshot;
}
