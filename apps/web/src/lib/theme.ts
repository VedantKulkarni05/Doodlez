export const THEME_STORAGE_KEY = "doodlez-theme";
export const THEME_CHANGE_EVENT = "doodlez:theme-change";
export const THEME_OPTIONS = ["system", "light", "dark"] as const;

export type ThemePreference = (typeof THEME_OPTIONS)[number];

export function normalizeTheme(value: unknown): ThemePreference {
  return value === "light" || value === "dark" ? value : "system";
}

/** Runs in the document head before paint, not during server rendering. */
export const themeBootstrap = `(()=>{try{const value=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});document.documentElement.dataset.theme=value==="light"||value==="dark"?value:"system"}catch{document.documentElement.dataset.theme="system"}})();`;

export function getTheme(): ThemePreference {
  return normalizeTheme(document.documentElement.dataset.theme);
}

export function getServerTheme(): ThemePreference {
  return "system";
}

export function setTheme(value: ThemePreference) {
  const theme = normalizeTheme(value);
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Keep the current session usable when storage is unavailable.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function subscribeTheme(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
    document.documentElement.dataset.theme = normalizeTheme(event.newValue);
    callback();
  };
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

/** Resolve the actual display theme, including system preference changes. */
export function getResolvedTheme(): "light" | "dark" {
  const preference = getTheme();
  return preference === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : preference;
}

export function getServerResolvedTheme(): "light" | "dark" {
  return "light";
}

export function subscribeResolvedTheme(callback: () => void) {
  const unsubscribe = subscribeTheme(callback);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  return () => {
    unsubscribe();
    media.removeEventListener("change", callback);
  };
}
