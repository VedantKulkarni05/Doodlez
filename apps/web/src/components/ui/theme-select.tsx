"use client";

import { useSyncExternalStore } from "react";
import { getServerTheme, getTheme, normalizeTheme, setTheme, subscribeTheme } from "@/lib/theme";

export function ThemeSelect() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);

  return (
    <label className="theme-select">
      <span className="sr-only">Appearance</span>
      <select value={theme} onChange={(event) => setTheme(normalizeTheme(event.target.value))}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
