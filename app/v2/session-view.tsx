import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  sessionChanged,
  viewCookie,
  viewField,
  viewHeader,
} from "~/lib/v2/session-view";

const View = createContext<string | null>(null);

function subscribe(check: () => void) {
  window.cookieStore?.addEventListener("change", check);
  window.addEventListener("pageshow", check);
  window.addEventListener("focus", check);
  document.addEventListener("visibilitychange", check);
  const interval = window.setInterval(check, 3000);
  return () => {
    window.cookieStore?.removeEventListener("change", check);
    window.removeEventListener("pageshow", check);
    window.removeEventListener("focus", check);
    document.removeEventListener("visibilitychange", check);
    window.clearInterval(interval);
  };
}

function BoundView({ tag, children }: { tag: string; children: ReactNode }) {
  // Pin the first render. Revalidation must never carry old drafts across
  // an account change, even if both accounts can see the same case.
  const initial = useRef(tag).current;
  // React Router leaves the first response in inline scripts after it
  // hydrates. A live update replaces the visible page but otherwise keeps
  // the old brief in the document. Clear only the consumed data chunks.
  useEffect(() => {
    for (const script of Array.from(document.scripts)) {
      if (
        !script.src &&
        script.textContent?.startsWith(
          "window.__reactRouterContext.streamController.enqueue(",
        )
      )
        script.textContent = "";
    }
  }, []);
  const active = useSyncExternalStore(
    subscribe,
    () =>
      initial === tag &&
      document.cookie
        .split(";")
        .some((part) => part.trim() === viewCookie + "=" + initial),
    () => true,
  );
  useEffect(() => {
    if (!active) location.replace(sessionChanged);
  }, [active]);
  return active ? (
    <View.Provider value={initial}>{children}</View.Provider>
  ) : null;
}
export function SessionView({
  tag,
  children,
}: {
  tag: string | null;
  children: ReactNode;
}) {
  return tag ? <BoundView tag={tag}>{children}</BoundView> : children;
}
export function ViewField() {
  const tag = useContext(View);
  return <input type="hidden" name={viewField} value={tag ?? ""} />;
}
export function useViewTag() {
  return useContext(View);
}
export function useViewPost() {
  const tag = useViewTag();
  return async (path: string, options: Omit<RequestInit, "method"> = {}) => {
    if (
      !tag ||
      !path.startsWith("/") ||
      new URL(path, location.origin).origin !== location.origin
    )
      throw new Error("Missing page context");
    const headers = new Headers(options.headers);
    headers.set(viewHeader, tag);
    const response = await fetch(path, {
      ...options,
      method: "POST",
      headers,
      mode: "same-origin",
    });
    if (response.status === 412 || response.status === 401) {
      location.replace(sessionChanged);
      throw new Error("Page session ended");
    }
    return response;
  };
}
