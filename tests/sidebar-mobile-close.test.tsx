import { act, create } from "react-test-renderer";
import { describe, expect, it, vi } from "vitest";

// ─── Mock react-router ────────────────────────────────────────────────────────
const mockNavigationState = {
  state: "idle" as "idle" | "loading" | "submitting",
};

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useNavigation: () => mockNavigationState,
  };
});

// ─── Mock use-mobile hook ─────────────────────────────────────────────────────
let mockIsMobile = true;
vi.mock("~/hooks/use-mobile", () => ({
  useIsMobile: () => mockIsMobile,
}));

// ─── Mock i18n ────────────────────────────────────────────────────────────────
vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: {
      sidebar: {
        title: "Navigation",
        mobileDescription: "desc",
        toggleLabel: "Toggle",
      },
    },
  }),
}));

import { SidebarProvider, useSidebar } from "~/components/ui/sidebar";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("SidebarProvider — mobile auto-close on navigation", () => {
  it("exposes setOpenMobile in context when mounted on mobile", () => {
    let capturedSetOpenMobile: ((v: boolean) => void) | null = null;

    function Observer() {
      const { setOpenMobile } = useSidebar();
      capturedSetOpenMobile = setOpenMobile;
      return null;
    }

    mockIsMobile = true;
    mockNavigationState.state = "idle";

    act(() => {
      create(
        <SidebarProvider>
          <Observer />
        </SidebarProvider>,
      );
    });

    expect(capturedSetOpenMobile).not.toBeNull();
  });

  it("does not throw when navigation.state is loading on desktop", () => {
    mockIsMobile = false;
    mockNavigationState.state = "loading";

    expect(() => {
      act(() => {
        create(
          <SidebarProvider>
            <div />
          </SidebarProvider>,
        );
      });
    }).not.toThrow();
  });
});
