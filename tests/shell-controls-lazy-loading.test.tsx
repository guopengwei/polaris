import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const { submit } = vi.hoisted(() => ({ submit: vi.fn() }));
vi.mock("react-router", async (load) => ({
  ...(await load<typeof import("react-router")>()),
  useFetcher: () => ({ submit, state: "idle" }),
  useRevalidator: () => ({ state: "idle", revalidate: vi.fn() }),
  useLocation: () => ({ pathname: "/features", search: "?tab=1", hash: "" }),
  useNavigation: () => ({ state: "idle" }),
  useSubmit: () => submit,
  useRouteLoaderData: () => ({ colorScheme: "light" }),
}));
vi.mock("~/hooks/use-reduced-motion", () => ({ useReducedMotion: () => true }));

function Controls() {
  return (
    <I18nProvider language="en" dictionary={en}>
      <TooltipProvider>
        <ColorSchemeToggle />
        <LanguageSwitcher />
        <Tooltip>
          <TooltipTrigger>Help</TooltipTrigger>
          <TooltipContent>Details</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </I18nProvider>
  );
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it("hydrates accessible shell triggers and retains theme, language and tooltip keyboard interactions", async () => {
  const originalScroll = HTMLElement.prototype.scrollIntoView;
  HTMLElement.prototype.scrollIntoView = vi.fn();
  const container = document.createElement("div");
  document.body.appendChild(container);
  try {
    container.innerHTML = renderToString(<Controls />);
    const theme = container.querySelector('[aria-haspopup="menu"]');
    expect(theme?.getAttribute("aria-label")).toBe(
      en.common.colorSchemeToggle.toggleLabel,
    );
    expect(
      container.querySelector('[role="combobox"]')?.getAttribute("aria-label"),
    ).toBe(en.common.languageSwitcher.label);
    render(<Controls />, { container, hydrate: true });
    expect(
      screen.getByRole("button", {
        name: en.common.colorSchemeToggle.toggleLabel,
      }),
    ).toBe(theme);
    if (!theme) throw new Error("Missing server-rendered theme trigger");
    fireEvent.keyDown(theme, { key: "ArrowDown" });
    const dark = await screen.findByRole("menuitem", {
      name: en.common.colorSchemeToggle.darkTheme,
    });
    fireEvent.keyDown(dark, { key: "Enter" });
    expect(submit).toHaveBeenCalledWith(
      { colorScheme: "dark", returnTo: "/features?tab=1" },
      expect.objectContaining({ action: "/api/color-scheme" }),
    );
    await waitFor(() => expect(document.activeElement).toBe(theme));
    const language = screen.getByRole("combobox");
    fireEvent.keyDown(language, { key: "ArrowDown" });
    const option = await screen.findByRole("option", { name: "Español" });
    fireEvent.keyDown(option, { key: "Enter" });
    const languagePost = submit.mock.calls.find(
      ([, options]) => options.action === "/api/language",
    );
    expect(languagePost?.[0].get("language")).toBe("es");
    expect(languagePost?.[0].get("returnTo")).toBe("/features?tab=1");
    await waitFor(() => expect(document.activeElement).toBe(language));
    const help = screen.getByRole("button", { name: "Help" });
    act(() => help.focus());
    const tooltip = await screen.findByRole("tooltip");
    expect(help.getAttribute("aria-describedby")).toBe(tooltip.id);
    fireEvent.keyDown(help, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
  } finally {
    HTMLElement.prototype.scrollIntoView = originalScroll;
  }
});
