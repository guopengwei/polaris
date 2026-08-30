import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";

/** Moves keyboard and screen-reader context after a real page navigation. */
export function NavigationFocusManager() {
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;

    const frame = window.requestAnimationFrame(() => {
      document.getElementById("app-main-content")?.focus({
        preventScroll: true,
      });
      setAnnouncement(document.title);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      {announcement}
    </div>
  );
}
