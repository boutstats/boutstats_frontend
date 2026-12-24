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

export interface AthleteListItem {
  id: string;
  givenName: string | null;
  familyName: string | null;
}

export interface MatchListItem {
  id: string;
  eventDate: string | null;
  status: string;
  outcome: string | null;
  method: string | null;
  athleteAId: string;
  athleteBId: string;
  winnerAthleteId: string | null;
}

export interface CatalogSnapshot {
  schemaReady: boolean;
  athletes: AthleteListItem[];
  matches: MatchListItem[];
  athleteCount: number;
  matchCount: number;
  message: string;
}

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";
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

export async function fetchCatalog(): Promise<CatalogSnapshot> {
  const response = await fetch(`${getApiBaseUrl()}/api/catalog`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Backend returned HTTP ${response.status}`);
  }
  return (await response.json()) as CatalogSnapshot;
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
