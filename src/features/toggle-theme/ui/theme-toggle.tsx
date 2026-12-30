"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/shared/ui/button";
import {
  getDarkSnapshot,
  getServerThemeSnapshot,
  subscribeTheme,
  toggleTheme,
} from "../model/theme-store";

export function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribeTheme,
    getDarkSnapshot,
    getServerThemeSnapshot,
  );

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}
