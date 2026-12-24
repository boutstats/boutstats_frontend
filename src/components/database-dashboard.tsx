"use client";

import { AlertTriangle, Database } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  fetchCatalog,
  fetchHealth,
  type CatalogSnapshot,
  type HealthResponse,
} from "@/lib/api";

function athleteLabel(givenName: string | null, familyName: string | null): string {
  const label = [givenName, familyName].filter(Boolean).join(" ").trim();
  return label.length > 0 ? label : "Unnamed athlete";
}

export function DatabaseDashboard() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [catalog, setCatalog] = useState<CatalogSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchHealth(), fetchCatalog()])
      .then(([healthResponse, catalogResponse]) => {
        setHealth(healthResponse);
        setCatalog(catalogResponse);
        setError(null);
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to load database status from the API.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-8">
      <Alert>
        <Database />
        <AlertTitle>PostgreSQL catalog</AlertTitle>
        <AlertDescription>
          The page reads athletes and matches through the NestJS API. The
          frontend never connects to PostgreSQL directly.
        </AlertDescription>
      </Alert>

      {error ? (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertTitle>API error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading database status...</p>
      ) : null}

      {health ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Database connection</CardTitle>
              <CardDescription>{health.database.message}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge variant={health.database.reachable ? "secondary" : "outline"}>
                {health.database.reachable ? "Reachable" : "Not reachable"}
              </Badge>
              <Badge variant={health.database.schemaReady ? "secondary" : "outline"}>
                {health.database.schemaReady ? "Schema ready" : "Schema pending"}
              </Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Public tables</CardTitle>
              <CardDescription>Read-only inspection of PostgreSQL</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{health.database.tableCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Stored rows</CardTitle>
              <CardDescription>
                Athletes {catalog?.athleteCount ?? 0}, matches {catalog?.matchCount ?? 0}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">
                {(catalog?.athleteCount ?? 0) + (catalog?.matchCount ?? 0)}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {health && health.database.tables.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Tables in public schema</CardTitle>
            <CardDescription>
              Names only. No migration or write was executed from this page.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {health.database.tables.map((table) => (
              <Badge key={table} variant="outline">
                {table}
              </Badge>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {catalog ? (
        <Card>
          <CardHeader>
            <CardTitle>Athletes</CardTitle>
            <CardDescription>
              {catalog.schemaReady
                ? "Rows currently stored in PostgreSQL"
                : catalog.message}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {catalog.athletes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No athlete rows are available yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Name</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {catalog.athletes.map((athlete) => (
                    <TableRow key={athlete.id}>
                      <TableCell>{athlete.id}</TableCell>
                      <TableCell>
                        {athleteLabel(athlete.givenName, athlete.familyName)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : null}

      {catalog ? (
        <Card>
          <CardHeader>
            <CardTitle>Matches</CardTitle>
            <CardDescription>
              {catalog.schemaReady
                ? "Rows currently stored in PostgreSQL"
                : catalog.message}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {catalog.matches.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No match rows are available yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Method</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {catalog.matches.map((match) => (
                    <TableRow key={match.id}>
                      <TableCell>{match.id}</TableCell>
                      <TableCell>{match.eventDate ?? "—"}</TableCell>
                      <TableCell>{match.status}</TableCell>
                      <TableCell>{match.outcome ?? "—"}</TableCell>
                      <TableCell>{match.method ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
