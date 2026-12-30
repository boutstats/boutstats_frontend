import { getApiBaseUrl } from "@/shared/config";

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

export async function fetchCatalog(): Promise<CatalogSnapshot> {
  const response = await fetch(`${getApiBaseUrl()}/api/catalog`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Backend returned HTTP ${response.status}`);
  }
  return (await response.json()) as CatalogSnapshot;
}
