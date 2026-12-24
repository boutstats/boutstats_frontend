import { DatabaseDashboard } from "@/components/database-dashboard";
import { SyntheticDashboard } from "@/components/synthetic-dashboard";

export default function Home() {
  return (
    <>
      <DatabaseDashboard />
      <SyntheticDashboard />
    </>
  );
}
