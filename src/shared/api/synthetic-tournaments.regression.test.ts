import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { afterEach, describe, it } from "node:test";
import {
  fetchSyntheticTournaments,
  parseSyntheticCatalogResponse,
  SYNTHETIC_CATALOG_DATA_KIND,
  SYNTHETIC_CATALOG_LABEL,
  SYNTHETIC_CATALOG_SOURCE,
  SyntheticCatalogRequestError,
  type SyntheticCatalogQuery,
  type SyntheticCatalogResponse,
  type SyntheticTournamentItem,
} from "./synthetic-tournaments";

const QUERY: SyntheticCatalogQuery = {
  sort: "eventDate",
  order: "asc",
  page: 1,
  pageSize: 10,
};

function validItem(
  overrides: Partial<SyntheticTournamentItem> = {},
): SyntheticTournamentItem {
  return {
    dataKind: SYNTHETIC_CATALOG_DATA_KIND,
    source: SYNTHETIC_CATALOG_SOURCE,
    tournamentExternalId: "910000001",
    tournamentName: "Synthetic Harbor Open",
    eventDate: "2026-01-10",
    resultsUrl: "https://example.test/910000001/results",
    placementsUrl: "https://example.test/910000001/placements",
    catalogUrl: "https://example.test/catalog",
    retrievedAt: "2026-05-02T10:00:00.000Z",
    ...overrides,
  };
}

function validResponse(
  overrides: Partial<SyntheticCatalogResponse> = {},
): SyntheticCatalogResponse {
  const items = overrides.items ?? [validItem()];
  return {
    dataKind: SYNTHETIC_CATALOG_DATA_KIND,
    label: SYNTHETIC_CATALOG_LABEL,
    items,
    page: 1,
    pageSize: 10,
    total: items.length,
    sort: "eventDate",
    order: "asc",
    ...overrides,
  };
}

function listen(
  handler: (request: IncomingMessage, response: ServerResponse) => void,
): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createServer(handler);
  return new Promise((resolve, reject) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("Failed to bind regression test server."));
        return;
      }
      resolve({
        url: `http://127.0.0.1:${address.port}`,
        close: () =>
          new Promise((closeResolve, closeReject) => {
            server.close((error) => {
              if (error) {
                closeReject(error);
                return;
              }
              closeResolve();
            });
          }),
      });
    });
  });
}

describe("parseSyntheticCatalogResponse", () => {
  it("accepts a contract-compliant synthetic catalog payload", () => {
    const parsed = parseSyntheticCatalogResponse(validResponse());
    assert.equal(parsed.total, 1);
    assert.equal(parsed.items[0]?.source, SYNTHETIC_CATALOG_SOURCE);
  });

  it("rejects unsafe pagination integers and pageSize outside 1..25", () => {
    assert.throws(
      () =>
        parseSyntheticCatalogResponse(
          validResponse({ page: Number.MAX_SAFE_INTEGER + 1 }),
        ),
      SyntheticCatalogRequestError,
    );
    assert.throws(
      () => parseSyntheticCatalogResponse(validResponse({ pageSize: 26 })),
      SyntheticCatalogRequestError,
    );
    assert.throws(
      () =>
        parseSyntheticCatalogResponse(
          validResponse({ total: Number.MAX_SAFE_INTEGER + 1 }),
        ),
      SyntheticCatalogRequestError,
    );
  });

  it("rejects invalid calendar dates, retrievedAt values, source, and dataKind", () => {
    assert.throws(
      () =>
        parseSyntheticCatalogResponse(
          validResponse({ items: [validItem({ eventDate: "2026-02-30" })] }),
        ),
      SyntheticCatalogRequestError,
    );
    assert.throws(
      () =>
        parseSyntheticCatalogResponse(
          validResponse({
            items: [validItem({ retrievedAt: "2026-05-02 10:00:00" })],
          }),
        ),
      SyntheticCatalogRequestError,
    );
    assert.throws(
      () =>
        parseSyntheticCatalogResponse(
          validResponse({
            items: [
              validItem({
                source: "other-source" as SyntheticTournamentItem["source"],
              }),
            ],
          }),
        ),
      SyntheticCatalogRequestError,
    );
    assert.throws(
      () =>
        parseSyntheticCatalogResponse({
          ...validResponse(),
          dataKind: "source-observation",
        }),
      SyntheticCatalogRequestError,
    );
  });

  it("rejects inconsistent pagination metadata", () => {
    assert.throws(
      () =>
        parseSyntheticCatalogResponse(
          validResponse({
            total: 8,
            items: [validItem()],
          }),
        ),
      SyntheticCatalogRequestError,
    );
    assert.throws(
      () =>
        parseSyntheticCatalogResponse(
          validResponse({
            page: 2,
            pageSize: 10,
            total: 8,
            items: [validItem()],
          }),
        ),
      SyntheticCatalogRequestError,
    );
  });

  it("accepts an empty page beyond the current result set", () => {
    const parsed = parseSyntheticCatalogResponse(
      validResponse({
        page: 99,
        pageSize: 10,
        total: 8,
        items: [],
      }),
    );
    assert.equal(parsed.items.length, 0);
    assert.equal(parsed.page, 99);
  });
});

describe("fetchSyntheticTournaments", () => {
  const originalBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  let closeServer: (() => Promise<void>) | undefined;

  afterEach(async () => {
    if (originalBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = originalBaseUrl;
    }
    if (closeServer) {
      await closeServer();
      closeServer = undefined;
    }
  });

  it("times out when headers arrive and the response body hangs", async () => {
    const server = await listen((_request, response) => {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.write('{"dataKind":"synthetic-test-data"');
    });
    closeServer = server.close;
    process.env.NEXT_PUBLIC_API_BASE_URL = server.url;

    await assert.rejects(
      () => fetchSyntheticTournaments(QUERY, undefined, { timeoutMs: 80 }),
      (cause: unknown) => {
        assert.ok(cause instanceof SyntheticCatalogRequestError);
        assert.match(cause.message, /timed out/i);
        return true;
      },
    );
  });

  it("keeps a caller abort distinct from a timeout", async () => {
    const server = await listen((_request, response) => {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.write('{"dataKind":"synthetic-test-data"');
    });
    closeServer = server.close;
    process.env.NEXT_PUBLIC_API_BASE_URL = server.url;

    const controller = new AbortController();
    const pending = fetchSyntheticTournaments(QUERY, controller.signal, {
      timeoutMs: 2000,
    });
    controller.abort();

    await assert.rejects(pending, (cause: unknown) => {
      assert.equal(
        cause instanceof SyntheticCatalogRequestError,
        false,
      );
      assert.ok(
        (cause instanceof DOMException && cause.name === "AbortError") ||
          (cause instanceof Error && cause.name === "AbortError"),
      );
      return true;
    });
  });

  it("returns a validated payload from a complete HTTP response", async () => {
    const payload = validResponse();
    const server = await listen((_request, response) => {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify(payload));
    });
    closeServer = server.close;
    process.env.NEXT_PUBLIC_API_BASE_URL = server.url;

    const parsed = await fetchSyntheticTournaments(QUERY, undefined, {
      timeoutMs: 1000,
    });
    assert.equal(parsed.total, 1);
    assert.equal(parsed.items[0]?.tournamentExternalId, "910000001");
  });
});
