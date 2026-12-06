"use client";
// Light and dark mode. The choice is applied before the page paints (see app/layout.js),
// saved in the browser, and announced with an "aa-theme" event so the 3D scenes can redraw.
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export const currentTheme = () => (typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark");

export function useTheme() {
  const [theme, setTheme] = useState("dark");
  useEffect(() => {
    setTheme(currentTheme());
    const on = () => setTheme(currentTheme());
    window.addEventListener("aa-theme", on);
    return () => window.removeEventListener("aa-theme", on);
  }, []);
  return theme;
}

export default function ThemeToggle() {
  const theme = useTheme();
  const next = theme === "light" ? "dark" : "light";
  const flip = () => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("aa-theme", next); } catch {}
    window.dispatchEvent(new Event("aa-theme"));
  };
  return (
    <button type="button" className="lx-theme" onClick={flip} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      {theme === "light" ? <Moon size={15} strokeWidth={2} aria-hidden="true" /> : <Sun size={15} strokeWidth={2} aria-hidden="true" />}
    </button>
  );
}
