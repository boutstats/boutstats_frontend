import Link from "next/link";
import { ThemeToggle } from "@/features/toggle-theme";
import { isSyntheticCatalogUiEnabled } from "@/shared/config";

export function AppHeader() {
  const showTournaments = isSyntheticCatalogUiEnabled();

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/" className="text-sm font-medium">
            boutstats
          </Link>
          {showTournaments ? (
            <nav aria-label="Demo">
              <Link
                href="/demo/tournaments"
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Tournaments
              </Link>
            </nav>
          ) : null}
        </div>
        <ThemeToggle />
        test
      </div>
    </header>
  );
}
