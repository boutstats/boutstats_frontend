import { getApiBaseUrl } from "@/shared/config";

export const SYNTHETIC_CATALOG_DATA_KIND = "synthetic-test-data" as const;
export const SYNTHETIC_CATALOG_LABEL = "Synthetic Test Data" as const;
export const SYNTHETIC_CATALOG_SOURCE = "usaw-results" as const;
export const SYNTHETIC_CATALOG_MAX_QUERY_LENGTH = 100;
export const SYNTHETIC_CATALOG_DEFAULT_PAGE = 1;
export const SYNTHETIC_CATALOG_DEFAULT_PAGE_SIZE = 10;
export const SYNTHETIC_CATALOG_MAX_PAGE_SIZE = 25;
export const SYNTHETIC_CATALOG_REQUEST_TIMEOUT_MS = 8000;

export type SyntheticCatalogSort = "eventDate" | "tournamentName";
export type SyntheticCatalogOrder = "asc" | "desc";

export interface SyntheticTournamentItem {
  dataKind: typeof SYNTHETIC_CATALOG_DATA_KIND;
  source: typeof SYNTHETIC_CATALOG_SOURCE;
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

export interface SyntheticCatalogFetchOptions {
  timeoutMs?: number;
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

function isAbortError(cause: unknown): boolean {
  return (
    (cause instanceof DOMException && cause.name === "AbortError") ||
    (cause instanceof Error && cause.name === "AbortError")
  );
}

function abortReason(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException("Aborted", "AbortError");
}

function isIsoCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return (
    year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1]
  );
}

function isIsoUtcDateTime(value: string): boolean {
  const match =
    /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d{1,3})?Z$/.exec(
      value,
    );
  return Boolean(match && isIsoCalendarDate(match[1]));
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

function readSafeInteger(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new SyntheticCatalogRequestError(
      `Synthetic catalog response is missing a valid ${key}.`,
    );
  }
  return value;
}

function expectedItemCount(
  page: number,
  pageSize: number,
  total: number,
): number {
  const offset = (page - 1) * pageSize;
  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response has invalid pagination values.",
    );
  }
  if (total === 0 || offset >= total) {
    return 0;
  }
  return Math.min(pageSize, total - offset);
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
  if (value.source !== SYNTHETIC_CATALOG_SOURCE) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog item has an unexpected source.",
    );
  }

  const eventDate = readString(value, "eventDate");
  if (!isIsoCalendarDate(eventDate)) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog item has an invalid eventDate.",
    );
  }

  const retrievedAt = readString(value, "retrievedAt");
  if (!isIsoUtcDateTime(retrievedAt)) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog item has an invalid retrievedAt.",
    );
  }

  return {
    dataKind: SYNTHETIC_CATALOG_DATA_KIND,
    source: SYNTHETIC_CATALOG_SOURCE,
    tournamentExternalId: readString(value, "tournamentExternalId"),
    tournamentName: readString(value, "tournamentName"),
    eventDate,
    resultsUrl: readString(value, "resultsUrl"),
    placementsUrl: readString(value, "placementsUrl"),
    catalogUrl: readString(value, "catalogUrl"),
    retrievedAt,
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

  const page = readSafeInteger(value, "page");
  const pageSize = readSafeInteger(value, "pageSize");
  const total = readSafeInteger(value, "total");
  if (
    page < 1 ||
    pageSize < 1 ||
    pageSize > SYNTHETIC_CATALOG_MAX_PAGE_SIZE ||
    total < 0
  ) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response has invalid pagination values.",
    );
  }

  const items = value.items.map(parseItem);
  if (items.length !== expectedItemCount(page, pageSize, total)) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response has inconsistent pagination values.",
    );
  }

  return {
    dataKind: SYNTHETIC_CATALOG_DATA_KIND,
    label: SYNTHETIC_CATALOG_LABEL,
    items,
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

function assertResponseMatchesQuery(
  response: SyntheticCatalogResponse,
  query: SyntheticCatalogQuery,
): void {
  if (
    response.page !== query.page ||
    response.pageSize !== query.pageSize ||
    response.sort !== query.sort ||
    response.order !== query.order
  ) {
    throw new SyntheticCatalogRequestError(
      "Synthetic catalog response does not match the requested pagination or sort.",
    );
  }
}

async function readJsonBody(
  response: Response,
  signal: AbortSignal,
): Promise<unknown> {
  if (signal.aborted) {
    throw abortReason(signal);
  }

  return await new Promise((resolve, reject) => {
    const onAbort = () => {
      reject(abortReason(signal));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    response.json().then(
      (payload: unknown) => {
        signal.removeEventListener("abort", onAbort);
        resolve(payload);
      },
      (cause: unknown) => {
        signal.removeEventListener("abort", onAbort);
        reject(cause);
      },
    );
  });
}

function rethrowRequestFailure(
  cause: unknown,
  signal: AbortSignal | undefined,
  timedOut: boolean,
): never {
  if (signal?.aborted) {
    throw cause;
  }
  if (timedOut) {
    throw new SyntheticCatalogRequestError(
      "The synthetic tournament catalog request timed out.",
    );
  }
  if (cause instanceof SyntheticCatalogRequestError) {
    throw cause;
  }
  if (cause instanceof SyntheticCatalogDisabledError) {
    throw cause;
  }
  if (isAbortError(cause)) {
    throw cause;
  }
  throw new SyntheticCatalogRequestError(
    "Unable to reach the synthetic tournament catalog API.",
  );
}

export async function fetchSyntheticTournaments(
  query: SyntheticCatalogQuery,
  signal?: AbortSignal,
  options?: SyntheticCatalogFetchOptions,
): Promise<SyntheticCatalogResponse> {
  const params = new URLSearchParams();
  appendQuery(params, query);

  const timeoutMs = options?.timeoutMs ?? SYNTHETIC_CATALOG_REQUEST_TIMEOUT_MS;
  const timeoutController = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, timeoutMs);
  const requestSignal = signal
    ? AbortSignal.any([signal, timeoutController.signal])
    : timeoutController.signal;

  try {
    const response = await fetch(
      `${getApiBaseUrl()}/api/synthetic/tournaments?${params.toString()}`,
      {
        cache: "no-store",
        signal: requestSignal,
      },
    );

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
      payload = await readJsonBody(response, requestSignal);
    } catch (cause: unknown) {
      if (signal?.aborted || timedOut || isAbortError(cause)) {
        throw cause;
      }
      throw new SyntheticCatalogRequestError(
        "Synthetic catalog response is not valid JSON.",
      );
    }

    const parsed = parseSyntheticCatalogResponse(payload);
    assertResponseMatchesQuery(parsed, query);
    return parsed;
  } catch (cause: unknown) {
    rethrowRequestFailure(cause, signal, timedOut);
  } finally {
    clearTimeout(timeoutId);
  }
}
