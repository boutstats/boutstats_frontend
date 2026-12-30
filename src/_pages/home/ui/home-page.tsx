import { DatabaseDashboard } from "@/widgets/database-catalog";
import { SyntheticDashboard } from "@/widgets/synthetic-ingestion";

export function HomePage() {
  return (
    <>
      <DatabaseDashboard />
      <SyntheticDashboard />
    </>
  );
}
