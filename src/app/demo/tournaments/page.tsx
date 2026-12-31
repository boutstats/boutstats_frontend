import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TournamentsPage } from "@/_pages/tournaments";
import { isSyntheticCatalogUiEnabled } from "@/shared/config";

export const metadata: Metadata = {
  title: "Tournaments · boutstats",
  description:
    "Synthetic tournament catalog demo from the isolated NestJS API.",
};

export default function DemoTournamentsRoute() {
  if (!isSyntheticCatalogUiEnabled()) {
    notFound();
  }

  return <TournamentsPage />;
}
