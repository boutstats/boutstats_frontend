"use client";

import { AlertTriangle, Database, Play } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  fetchLatestRun,
  startSyntheticRun,
  type SyntheticRunSnapshot,
} from "@/lib/api";

function statusLabel(status: SyntheticRunSnapshot["status"]): string {
  switch (status) {
    case "idle":
      return "Idle";
    case "running":
      return "Running";
    case "completed":
      return "Completed";
    case "failed":
      return "Failed";
    case "stopped":
      return "Stopped after access restriction";
  }
}

export function SyntheticDashboard() {
  const reduceMotion = useReducedMotion();
  const [snapshot, setSnapshot] = useState<SyntheticRunSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetchLatestRun()
      .then((data) => {
        setSnapshot(data);
        setError(null);
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to load synthetic results from the local API.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  async function onRun() {
    setRunning(true);
    setError(null);
    try {
      const data = await startSyntheticRun();
      setSnapshot(data);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The synthetic scenario could not be started.",
      );
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <Alert>
        <Database />
        <AlertTitle>Synthetic Test Data</AlertTitle>
        <AlertDescription>
          This page shows fictional bout records processed by the local NestJS
          API. It does not display real athlete data and does not contact the
          candidate results source.
        </AlertDescription>
      </Alert>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Synthetic ingestion demo
          </h1>
          <p className="text-sm text-muted-foreground">
            Manual run only. Automatic collection is not enabled.
          </p>
        </div>
        <Button type="button" onClick={onRun} disabled={running}>
          <Play data-icon="inline-start" />
          {running ? "Running scenario..." : "Run synthetic scenario"}
        </Button>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertTriangle />
          <AlertTitle>API error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading latest run...</p>
      ) : null}

      {snapshot ? (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="grid gap-4 md:grid-cols-3"
        >
          <Card>
            <CardHeader>
              <CardTitle>Processing status</CardTitle>
              <CardDescription>Latest local synthetic run</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-2">
              <Badge variant="secondary">{statusLabel(snapshot.status)}</Badge>
              <span className="text-sm text-muted-foreground">
                {snapshot.library}
              </span>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Processed records</CardTitle>
              <CardDescription>Includes incomplete and ambiguous rows</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{snapshot.processedCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Stored unique bouts</CardTitle>
              <CardDescription>
                Inserted {snapshot.inserted}, duplicates {snapshot.duplicates},
                corrections {snapshot.corrections}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{snapshot.storedCount}</p>
            </CardContent>
          </Card>
        </motion.div>
      ) : null}

      {snapshot ? (
        <Card>
          <CardHeader>
            <CardTitle>Results table</CardTitle>
            <CardDescription>
              Synthetic Test Data imported into the in-memory store
            </CardDescription>
          </CardHeader>
          <CardContent>
            {snapshot.records.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No stored bouts yet. Run the synthetic scenario to populate this
                table.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bout</TableHead>
                    <TableHead>Tournament</TableHead>
                    <TableHead>Athletes</TableHead>
                    <TableHead>Winner</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Weight</TableHead>
                    <TableHead>Version</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {snapshot.records.map((record) => (
                    <TableRow key={record.boutId}>
                      <TableCell>{record.boutId}</TableCell>
                      <TableCell>{record.tournament}</TableCell>
                      <TableCell>
                        {record.athleteA} vs {record.athleteB}
                      </TableCell>
                      <TableCell>{record.winner}</TableCell>
                      <TableCell>{record.method ?? "—"}</TableCell>
                      <TableCell>{record.weightClass ?? "—"}</TableCell>
                      <TableCell>{record.version}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : null}

      {snapshot ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Incomplete records</CardTitle>
              <CardDescription>Missing required fields</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {snapshot.incomplete.length === 0 ? (
                <p className="text-sm text-muted-foreground">None</p>
              ) : (
                snapshot.incomplete.map((item) => (
                  <p key={`${item.boutId}-${item.pageUrl}`} className="text-sm">
                    {item.boutId ?? "unknown bout"}: missing{" "}
                    {item.missingFields.join(", ")}
                  </p>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Ambiguous records</CardTitle>
              <CardDescription>
                Quarantined instead of merged by name
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {snapshot.ambiguous.length === 0 ? (
                <p className="text-sm text-muted-foreground">None</p>
              ) : (
                snapshot.ambiguous.map((item, index) => (
                  <p key={`${item.boutId}-${item.athleteName}-${index}`} className="text-sm">
                    {item.athleteName}: {item.reason}
                  </p>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {snapshot ? (
        <Card>
          <CardHeader>
            <CardTitle>Errors</CardTitle>
            <CardDescription>
              Network failures and access-restriction stops
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {snapshot.errors.length === 0 ? (
              <p className="text-sm text-muted-foreground">None</p>
            ) : (
              snapshot.errors.map((item, index) => (
                <p key={`${item.url}-${index}`} className="text-sm">
                  {item.kind}: {item.message}
                </p>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
