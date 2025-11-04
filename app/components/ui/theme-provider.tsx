import { useState, useEffect } from "react";

type Theme = "light" | "dark" | "system";

// Theme provider component
interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
}

export function ThemeProvider({ children, defaultTheme = "system" }: ThemeProviderProps) {
  const [themeState, setThemeState] = useState<Theme>(() => {
    // Get initial theme from localStorage or system preference
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("theme") as Theme | null;
      if (stored) return stored;
      return "system";
    }
    return "system";
  });

  const [isSystemDark, setIsSystemDark] = useState(false);

  // Check system preference
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setIsSystemDark(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsSystemDark(e.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Get effective theme (what's actually applied)
  const effectiveTheme: "light" | "dark" =
    themeState === "system" ? (isSystemDark ? "dark" : "light") : themeState;

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;

    if (effectiveTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    // Store preference
    localStorage.setItem("theme", themeState);
  }, [themeState, effectiveTheme]);

  // Set default theme if none exists
  useEffect(() => {
    if (!localStorage.getItem("theme") && defaultTheme !== "system") {
      setThemeState(defaultTheme);
    }
  }, [defaultTheme]);

  return (
    <div className={effectiveTheme} data-theme={themeState}>
      {children}
    </div>
  );
}