"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const subscribeSystem = (onChange: () => void) => {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const readSystemDark = () => window.matchMedia(DARK_QUERY).matches;
const noSystemDark = () => false;

const subscribeNoop = () => () => {};
const readMounted = () => true;
const readNotMounted = () => false;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribeNoop, readMounted, readNotMounted);
  const systemDark = useSyncExternalStore(subscribeSystem, readSystemDark, noSystemDark);

  const isDark = theme === "dark" || (theme === "system" && systemDark);

  const toggle = () => setTheme(isDark ? "light" : "dark");

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن"}
      title={isDark ? "الوضع الفاتح" : "الوضع الداكن"}
      className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-surface hover:bg-surface/80 border border-border/40 text-text-primary transition-all duration-300 shadow-xs hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
    >
      {!mounted ? (
        <span className="w-4 h-4 sm:w-5 sm:h-5" />
      ) : isDark ? (
        <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400 transition-all duration-300" />
      ) : (
        <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-text-secondary transition-all duration-300" />
      )}
    </button>
  );
}
