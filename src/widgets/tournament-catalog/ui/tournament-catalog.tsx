"use client";

import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  RotateCcw,
  Search,
} from "lucide-react";
import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import {
  tournamentEventIdLabel,
  tournamentSourceLabel,
} from "@/entities/tournament";
import {
  fetchSyntheticTournaments,
  SYNTHETIC_CATALOG_DEFAULT_PAGE,
  SYNTHETIC_CATALOG_DEFAULT_PAGE_SIZE,
  SYNTHETIC_CATALOG_MAX_PAGE_SIZE,
  SYNTHETIC_CATALOG_MAX_QUERY_LENGTH,
  SyntheticCatalogDisabledError,
  type SyntheticCatalogOrder,
  type SyntheticCatalogResponse,
  type SyntheticCatalogSort,
} from "@/shared/api";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

const PAGE_SIZE_OPTIONS = [5, 10, 25] as const;

const fieldClassName =
  "h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

interface CatalogFilters {
  q: string;
  dateFrom: string;
  dateTo: string;
  sort: SyntheticCatalogSort;
  order: SyntheticCatalogOrder;
  page: number;
  pageSize: number;
}

const DEFAULT_FILTERS: CatalogFilters = {
  q: "",
  dateFrom: "",
  dateTo: "",
  sort: "eventDate",
  order: "asc",
  page: SYNTHETIC_CATALOG_DEFAULT_PAGE,
  pageSize: SYNTHETIC_CATALOG_DEFAULT_PAGE_SIZE,
};

type CatalogStatus = "loading" | "ready" | "empty" | "error" | "disabled";

function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

function CatalogSkeleton() {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="h-9 animate-pulse rounded-md bg-muted motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function TournamentCatalog() {
  const searchId = useId();
  const dateFromId = useId();
  const dateToId = useId();
  const sortId = useId();
  const orderId = useId();
  const pageSizeId = useId();
  const statusId = useId();

  const [draftQuery, setDraftQuery] = useState("");
  const [filters, setFilters] = useState<CatalogFilters>(DEFAULT_FILTERS);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState<CatalogStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<SyntheticCatalogResponse | null>(
    null,
  );

  const dateRangeInvalid =
    Boolean(filters.dateFrom) &&
    Boolean(filters.dateTo) &&
    filters.dateFrom > filters.dateTo;
  const viewStatus: CatalogStatus = dateRangeInvalid ? "error" : status;
  const viewErrorMessage = dateRangeInvalid
    ? "Date from must not be after date to."
    : errorMessage;

  useEffect(() => {
    if (dateRangeInvalid) {
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    fetchSyntheticTournaments(
      {
        q: filters.q,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        sort: filters.sort,
        order: filters.order,
        page: filters.page,
        pageSize: filters.pageSize,
      },
      controller.signal,
    )
      .then((response) => {
        if (cancelled) {
          return;
        }
        setSnapshot(response);
        setStatus(response.total === 0 ? "empty" : "ready");
      })
      .catch((cause: unknown) => {
        if (cancelled || controller.signal.aborted) {
          return;
        }
        if (cause instanceof DOMException && cause.name === "AbortError") {
          return;
        }
        setSnapshot(null);
        if (cause instanceof SyntheticCatalogDisabledError) {
          setStatus("disabled");
          setErrorMessage(cause.message);
          return;
        }
        setStatus("error");
        setErrorMessage(
          cause instanceof Error
            ? cause.message
            : "Unable to load the synthetic tournament catalog.",
        );
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [dateRangeInvalid, filters, reloadKey]);

  const totalPages = snapshot
    ? pageCount(snapshot.total, snapshot.pageSize)
    : 1;

  const resultSummary = useMemo(() => {
    if (viewStatus === "loading") {
      return "Loading synthetic tournaments...";
    }
    if (viewStatus === "disabled") {
      return "Synthetic catalog API is disabled.";
    }
    if (viewStatus === "error") {
      return viewErrorMessage ?? "Unable to load tournaments.";
    }
    if (!snapshot) {
      return "No tournament results.";
    }
    if (snapshot.total === 0) {
      return "0 tournaments found.";
    }
    return `${snapshot.total} tournament${snapshot.total === 1 ? "" : "s"} found.`;
  }, [snapshot, viewErrorMessage, viewStatus]);

  function updateFilters(patch: Partial<CatalogFilters>, resetPage = true) {
    setStatus("loading");
    setErrorMessage(null);
    setFilters((current) => ({
      ...current,
      ...patch,
      page: resetPage ? SYNTHETIC_CATALOG_DEFAULT_PAGE : (patch.page ?? current.page),
    }));
  }

  function onSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateFilters({
      q: draftQuery.trim().slice(0, SYNTHETIC_CATALOG_MAX_QUERY_LENGTH),
    });
  }

  function onReset() {
    setDraftQuery("");
    setStatus("loading");
    setErrorMessage(null);
    setFilters(DEFAULT_FILTERS);
    // DEFAULT_FILTERS is a stable object. Reset must still reload when the
    // current filters are already at that initial state, including a repeated
    // click or a reset during an in-flight request.
    setReloadKey((value) => value + 1);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <Alert>
        <FlaskConical />
        <AlertTitle>Synthetic Test Data</AlertTitle>
        <AlertDescription>
          This demo lists fictional tournament observations from the isolated
          NestJS synthetic catalog API. These rows are not real tournaments and
          are not loaded from USA Wrestling.
        </AlertDescription>
      </Alert>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Tournaments</h1>
            <Badge>Synthetic Test Data</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Technical catalog demo. Search, dates, sorting, and pagination are
            applied by the API.
          </p>
        </div>
        <p id={statusId} className="text-sm text-muted-foreground" aria-live="polite">
          {resultSummary}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Catalog filters</CardTitle>
          <CardDescription>
            Search is limited to {SYNTHETIC_CATALOG_MAX_QUERY_LENGTH} characters.
            Page size cannot exceed {SYNTHETIC_CATALOG_MAX_PAGE_SIZE}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={onSearchSubmit}>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="grid gap-1.5 md:col-span-2">
                <label htmlFor={searchId} className="text-sm font-medium">
                  Search by tournament name
                </label>
                <div className="flex gap-2">
                  <input
                    id={searchId}
                    name="q"
                    type="search"
                    value={draftQuery}
                    maxLength={SYNTHETIC_CATALOG_MAX_QUERY_LENGTH}
                    autoComplete="off"
                    placeholder="Synthetic Harbor Open"
                    className={fieldClassName}
                    onChange={(event) => setDraftQuery(event.target.value)}
                  />
                  <Button type="submit">
                    <Search data-icon="inline-start" />
                    Search
                  </Button>
                </div>
              </div>
              <div className="grid gap-1.5">
                <label htmlFor={dateFromId} className="text-sm font-medium">
                  Date from
                </label>
                <input
                  id={dateFromId}
                  name="dateFrom"
                  type="date"
                  value={filters.dateFrom}
                  className={fieldClassName}
                  onChange={(event) =>
                    updateFilters({ dateFrom: event.target.value })
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor={dateToId} className="text-sm font-medium">
                  Date to
                </label>
                <input
                  id={dateToId}
                  name="dateTo"
                  type="date"
                  value={filters.dateTo}
                  className={fieldClassName}
                  onChange={(event) =>
                    updateFilters({ dateTo: event.target.value })
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor={sortId} className="text-sm font-medium">
                  Sort by
                </label>
                <select
                  id={sortId}
                  name="sort"
                  value={filters.sort}
                  className={fieldClassName}
                  onChange={(event) =>
                    updateFilters({
                      sort: event.target.value as SyntheticCatalogSort,
                    })
                  }
                >
                  <option value="eventDate">Event date</option>
                  <option value="tournamentName">Tournament name</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <label htmlFor={orderId} className="text-sm font-medium">
                  Sort direction
                </label>
                <select
                  id={orderId}
                  name="order"
                  value={filters.order}
                  className={fieldClassName}
                  onChange={(event) =>
                    updateFilters({
                      order: event.target.value as SyntheticCatalogOrder,
                    })
                  }
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <label htmlFor={pageSizeId} className="text-sm font-medium">
                  Page size
                </label>
                <select
                  id={pageSizeId}
                  name="pageSize"
                  value={filters.pageSize}
                  className={fieldClassName}
                  onChange={(event) =>
                    updateFilters({ pageSize: Number(event.target.value) })
                  }
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <Button type="button" variant="outline" onClick={onReset}>
                  <RotateCcw data-icon="inline-start" />
                  Reset filters
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {viewStatus === "disabled" ? (
        <Alert>
          <AlertTriangle />
          <AlertTitle>Synthetic catalog API is disabled</AlertTitle>
          <AlertDescription>
            The local backend returned HTTP 404 for
            `/api/synthetic/tournaments`. Start the API with
            `BOUTSTATS_SYNTHETIC_CATALOG_API=1` to enable this isolated demo
            route. No local tournament rows are shown.
          </AlertDescription>
        </Alert>
      ) : null}

      {viewStatus === "error" ? (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertTitle>API error</AlertTitle>
          <AlertDescription>
            {viewErrorMessage ?? "Unable to load the synthetic tournament catalog."}{" "}
            Local fallback data is not used.
          </AlertDescription>
        </Alert>
      ) : null}

      {viewStatus === "error" || viewStatus === "disabled" ? (
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setStatus("loading");
              setErrorMessage(null);
              setReloadKey((value) => value + 1);
            }}
          >
            Retry request
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Tournament observations</CardTitle>
          <CardDescription>
            Columns are limited to fields returned by the synthetic catalog API.
            Source action URLs are omitted so they cannot be opened as live
            USA Wrestling pages.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {viewStatus === "loading" ? (
            <>
              <p className="sr-only">Loading synthetic tournaments</p>
              <CatalogSkeleton />
            </>
          ) : null}

          {viewStatus === "empty" ? (
            <p className="text-sm text-muted-foreground">
              No synthetic tournaments match the current filters.
            </p>
          ) : null}

          {viewStatus === "ready" && snapshot ? (
            <Table>
              <TableCaption>
                Synthetic Test Data. Fictional tournament observations, not real
                events.
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Tournament</TableHead>
                  <TableHead scope="col">Event Date</TableHead>
                  <TableHead scope="col">Event ID</TableHead>
                  <TableHead scope="col">Source</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {snapshot.items.map((item) => (
                  <TableRow key={`${item.source}-${item.tournamentExternalId}`}>
                    <TableCell className="font-medium">
                      {item.tournamentName}
                    </TableCell>
                    <TableCell>{item.eventDate}</TableCell>
                    <TableCell>
                      {tournamentEventIdLabel(item.tournamentExternalId)}
                    </TableCell>
                    <TableCell>
                      {tournamentSourceLabel(item.source)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : null}

          {viewStatus === "ready" && snapshot ? (
            <nav
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              aria-label="Tournament catalog pagination"
            >
              <p className="text-sm text-muted-foreground">
                Page {snapshot.page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={snapshot.page <= 1}
                  onClick={() =>
                    updateFilters({ page: snapshot.page - 1 }, false)
                  }
                >
                  <ChevronLeft data-icon="inline-start" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={snapshot.page >= totalPages}
                  onClick={() =>
                    updateFilters({ page: snapshot.page + 1 }, false)
                  }
                >
                  Next
                  <ChevronRight data-icon="inline-end" />
                </Button>
              </div>
            </nav>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
