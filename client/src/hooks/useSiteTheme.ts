import { useEffect, useState } from "react";

export type SiteTheme = "light" | "dark";

/** Shared light/dark theme for the public pages (also toggles the global `dark` class for dialogs). */
export function useSiteTheme() {
  const [theme, setTheme] = useState<SiteTheme>(() => {
    const stored = localStorage.getItem("malath:theme");
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("malath:theme", theme);
    return () => document.documentElement.classList.remove("dark");
  }, [theme]);

  return { theme, toggleTheme: () => setTheme(value => (value === "dark" ? "light" : "dark")) };
}
