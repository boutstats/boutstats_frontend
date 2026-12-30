import { ThemeToggle } from "@/features/toggle-theme";

export function AppHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
        <p className="text-sm font-medium">boutstats</p>
        <ThemeToggle />
        test
      </div>
    </header>
  );
}
