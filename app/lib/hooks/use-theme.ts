import { useEffect, useState } from "react";

type Theme = "light" | "dark" | "system";

interface ThemeConfig {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  effectiveTheme: "light" | "dark";
  toggleTheme: () => void;
  isSystemDark: boolean;
}

export function useTheme(): ThemeConfig {
  const [theme, setThemeState] = useState<Theme>(() => {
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
    theme === "system" ? (isSystemDark ? "dark" : "light") : theme;

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;

    if (effectiveTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    // Store preference
    localStorage.setItem("theme", theme);
  }, [theme, effectiveTheme]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    if (theme === "light") {
      setTheme("dark");
    } else if (theme === "dark") {
      setTheme("light");
    } else {
      // If system, toggle to opposite of current effective theme
      setTheme(effectiveTheme === "light" ? "dark" : "light");
    }
  };

  return {
    theme,
    setTheme,
    effectiveTheme,
    toggleTheme,
    isSystemDark,
  };
}

// Hook for theme-aware colors
export function useThemeColors() {
  const { effectiveTheme } = useTheme();

  return {
    isDark: effectiveTheme === "dark",
    colors: {
      background:
        effectiveTheme === "dark" ? "hsl(222.2 84% 4.9%)" : "hsl(0 0% 100%)",
      foreground:
        effectiveTheme === "dark" ? "hsl(210 40% 98%)" : "hsl(222.2 84% 4.9%)",
      card:
        effectiveTheme === "dark" ? "hsl(222.2 84% 4.9%)" : "hsl(0 0% 100%)",
      cardForeground:
        effectiveTheme === "dark" ? "hsl(210 40% 98%)" : "hsl(222.2 84% 4.9%)",
      popover:
        effectiveTheme === "dark" ? "hsl(222.2 84% 4.9%)" : "hsl(0 0% 100%)",
      popoverForeground:
        effectiveTheme === "dark" ? "hsl(210 40% 98%)" : "hsl(222.2 84% 4.9%)",
      primary:
        effectiveTheme === "dark"
          ? "hsl(217.2 91.2% 59.8%)"
          : "hsl(222.2 47.4% 11.2%)",
      primaryForeground:
        effectiveTheme === "dark" ? "hsl(222.2 84% 4.9%)" : "hsl(210 40% 98%)",
      secondary:
        effectiveTheme === "dark"
          ? "hsl(217.2 32.6% 17.5%)"
          : "hsl(210 40% 96%)",
      secondaryForeground:
        effectiveTheme === "dark"
          ? "hsl(210 40% 98%)"
          : "hsl(222.2 47.4% 11.2%)",
      muted:
        effectiveTheme === "dark"
          ? "hsl(217.2 32.6% 17.5%)"
          : "hsl(210 40% 96%)",
      mutedForeground:
        effectiveTheme === "dark"
          ? "hsl(215 20.2% 65.1%)"
          : "hsl(215.4 16.3% 46.9%)",
      accent:
        effectiveTheme === "dark"
          ? "hsl(217.2 32.6% 17.5%)"
          : "hsl(210 40% 96%)",
      accentForeground:
        effectiveTheme === "dark"
          ? "hsl(210 40% 98%)"
          : "hsl(222.2 47.4% 11.2%)",
      destructive:
        effectiveTheme === "dark" ? "hsl(0 62.8% 30.6%)" : "hsl(0 84.2% 60.2%)",
      destructiveForeground:
        effectiveTheme === "dark" ? "hsl(210 40% 98%)" : "hsl(210 40% 98%)",
      border:
        effectiveTheme === "dark"
          ? "hsl(217.2 32.6% 17.5%)"
          : "hsl(214.3 31.8% 91.4%)",
      input:
        effectiveTheme === "dark"
          ? "hsl(217.2 32.6% 17.5%)"
          : "hsl(214.3 31.8% 91.4%)",
      ring:
        effectiveTheme === "dark"
          ? "hsl(217.2 91.2% 59.8%)"
          : "hsl(222.2 84% 4.9%)",
    },
  };
}

// Export ThemeProvider from component file
export { ThemeProvider } from "~/components/ui/theme-provider";

// Hook for theme transitions
export function useThemeTransition() {
  const { effectiveTheme } = useTheme();

  const addTransition = () => {
    const style = document.createElement("style");
    style.textContent = `
      * {
        transition-property: background-color, border-color, color, fill, stroke !important;
        transition-duration: 300ms !important;
        transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1) !important;
      }
    `;
    document.head.appendChild(style);

    // Remove after transition
    setTimeout(() => {
      document.head.removeChild(style);
    }, 300);
  };

  return { addTransition };
}
