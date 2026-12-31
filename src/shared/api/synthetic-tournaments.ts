import { getApiBaseUrl } from "@/shared/config";

export const SYNTHETIC_CATALOG_DATA_KIND = "synthetic-test-data" as const;
export const SYNTHETIC_CATALOG_LABEL = "Synthetic Test Data" as const;
export const SYNTHETIC_CATALOG_MAX_QUERY_LENGTH = 100;
export const SYNTHETIC_CATALOG_DEFAULT_PAGE = 1;
export const SYNTHETIC_CATALOG_DEFAULT_PAGE_SIZE = 10;
export const SYNTHETIC_CATALOG_MAX_PAGE_SIZE = 25;
const SYNTHETIC_CATALOG_REQUEST_TIMEOUT_MS = 8000;

export type SyntheticCatalogSort = "eventDate" | "tournamentName";
export type SyntheticCatalogOrder = "asc" | "desc";

export interface SyntheticTournamentItem {
  dataKind: typeof SYNTHETIC_CATALOG_DATA_KIND;
  source: string;
  tournamentExternalId: string;
  tournamentName: string;
  eventDate: string;
  resultsUrl: string;
  placementsUrl: string;
  catalogUrl: string;
  retrievedAt: string;
}

export interface SyntheticCatalogResponse {
  dataKind: typeof SYNTHETIC_CATALOG_DATA_KIND;
  label: typeof SYNTHETIC_CATALOG_LABEL;
  items: SyntheticTournamentItem[];
  page: number;
  pageSize: number;
  total: number;
  sort: SyntheticCatalogSort;
  order: SyntheticCatalogOrder;
}

export interface SyntheticCatalogQuery {
  q?: string;
  dateFrom?: string;
  dateTo?: string;
  sort: SyntheticCatalogSort;
  order: SyntheticCatalogOrder;
  page: number;
  pageSize: number;
}

export class SyntheticCatalogDisabledError extends Error {
  constructor() {
    super("Synthetic tournament catalog API is disabled.");
    this.name = "SyntheticCatalogDisabledError";
  }
}

export class SyntheticCatalogRequestError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "SyntheticCatalogRequestError";
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.length === 0) {
    throw new SyntheticCatalogRequestError(
      `Synthetic catalog response is missing a valid ${key}.`,
    );
  }
  return value;
}

function readInteger(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new SyntheticCatalogRequestError(
      `Synthetic catalog response is missing a valid ${key}.`,
    );
  }
  return value;
}

function parseItem(value: unknown): SyntheticTournamentItem {
  if (!isRecord(value)) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog item is not an object.",
    );
  }
  if (value.dataKind !== SYNTHETIC_CATALOG_DATA_KIND) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog item is missing the synthetic-test-data mark.",
    );
  }

  return {
    dataKind: SYNTHETIC_CATALOG_DATA_KIND,
    source: readString(value, "source"),
    tournamentExternalId: readString(value, "tournamentExternalId"),
    tournamentName: readString(value, "tournamentName"),
    eventDate: readString(value, "eventDate"),
    resultsUrl: readString(value, "resultsUrl"),
    placementsUrl: readString(value, "placementsUrl"),
    catalogUrl: readString(value, "catalogUrl"),
    retrievedAt: readString(value, "retrievedAt"),
  };
}

export function parseSyntheticCatalogResponse(
  value: unknown,
): SyntheticCatalogResponse {
  if (!isRecord(value)) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response is not an object.",
    );
  }
  if (value.dataKind !== SYNTHETIC_CATALOG_DATA_KIND) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response is missing the synthetic-test-data mark.",
    );
  }
  if (value.label !== SYNTHETIC_CATALOG_LABEL) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response is missing the Synthetic Test Data label.",
    );
  }
  if (!Array.isArray(value.items)) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response is missing items.",
    );
  }
  if (value.sort !== "eventDate" && value.sort !== "tournamentName") {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response has an unexpected sort field.",
    );
  }
  if (value.order !== "asc" && value.order !== "desc") {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response has an unexpected sort order.",
    );
  }

  const page = readInteger(value, "page");
  const pageSize = readInteger(value, "pageSize");
  const total = readInteger(value, "total");
  if (page < 1 || pageSize < 1 || total < 0) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response has invalid pagination values.",
    );
  }

  return {
    dataKind: SYNTHETIC_CATALOG_DATA_KIND,
    label: SYNTHETIC_CATALOG_LABEL,
    items: value.items.map(parseItem),
    page,
    pageSize,
    total,
    sort: value.sort,
    order: value.order,
  };
}

function appendQuery(
  params: URLSearchParams,
  query: SyntheticCatalogQuery,
): void {
  const search = query.q?.trim();
  if (search) {
    params.set("q", search.slice(0, SYNTHETIC_CATALOG_MAX_QUERY_LENGTH));
  }
  if (query.dateFrom) {
    params.set("dateFrom", query.dateFrom);
  }
  if (query.dateTo) {
    params.set("dateTo", query.dateTo);
  }
  params.set("sort", query.sort);
  params.set("order", query.order);
  params.set("page", String(query.page));
  params.set("pageSize", String(query.pageSize));
}

export async function fetchSyntheticTournaments(
  query: SyntheticCatalogQuery,
  signal?: AbortSignal,
): Promise<SyntheticCatalogResponse> {
  const params = new URLSearchParams();
  appendQuery(params, query);

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => {
    timeoutController.abort();
  }, SYNTHETIC_CATALOG_REQUEST_TIMEOUT_MS);
  const requestSignal = signal
    ? AbortSignal.any([signal, timeoutController.signal])
    : timeoutController.signal;

  let response: Response;
  try {
    response = await fetch(
      `${getApiBaseUrl()}/api/synthetic/tournaments?${params.toString()}`,
      {
        cache: "no-store",
        signal: requestSignal,
      },
    );
  } catch (cause: unknown) {
    if (signal?.aborted) {
      throw cause;
    }
    throw new SyntheticCatalogRequestError(
      "Unable to reach the synthetic tournament catalog API.",
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 404) {
    throw new SyntheticCatalogDisabledError();
  }
  if (!response.ok) {
    throw new SyntheticCatalogRequestError(
      `Backend returned HTTP ${response.status}`,
      response.status,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response is not valid JSON.",
    );
  }

  return parseSyntheticCatalogResponse(payload);
}
