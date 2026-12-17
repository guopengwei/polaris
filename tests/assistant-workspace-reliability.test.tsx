import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { act, type ComponentProps, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  encodeTurnFrame,
  TURN_CONTENT_TYPE,
} from "~/lib/assistant/turn-stream";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import type { AssistantPromptSuggestion } from "~/lib/services/assistant-workspace.server";
import AssistantWorkspaceRoute, {
  ASSISTANT_INITIAL_RESPONSE_DEADLINE_MS,
  ASSISTANT_STREAM_IDLE_DEADLINE_MS,
} from "~/routes/dashboard/assistant";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  revalidate: vi.fn(),
  toastError: vi.fn(),
  toastInfo: vi.fn(),
}));

vi.mock("react-router", () => ({
  data: (value: unknown) => value,
  redirect: (path: string) => ({ path }),
  Form: ({ children, ...props }: ComponentProps<"form">) => (
    <form {...props}>{children}</form>
  ),
  NavLink: ({
    children,
    className,
    prefetch: _prefetch,
    to,
    ...props
  }: Omit<ComponentProps<"a">, "className" | "href"> & {
    children: ReactNode;
    className?: string | ((state: { isPending: boolean }) => string);
    prefetch?: string;
    to: string;
  }) => (
    <a
      {...props}
      href={to}
      className={
        typeof className === "function"
          ? className({ isPending: false })
          : className
      }
    >
      {children}
    </a>
  ),
  useNavigate: () => mocks.navigate,
  useParams: () => ({}),
  useRevalidator: () => ({ revalidate: mocks.revalidate, state: "idle" }),
  useRouteLoaderData: () => null,
}));

vi.mock("sonner", () => ({
  toast: {
    error: mocks.toastError,
    info: mocks.toastInfo,
  },
}));

vi.mock("~/components/ai-elements/conversation", () => ({
  Conversation: ({ children }: { children: ReactNode }) => (
    <div role="log">{children}</div>
  ),
  ConversationContent: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
  ConversationScrollButton: () => null,
}));

vi.mock("~/components/ai-elements/message", () => ({
  Message: ({
    children,
    from: _from,
    ...props
  }: ComponentProps<"div"> & { from: string }) => (
    <div {...props}>{children}</div>
  ),
  MessageContent: ({ children, ...props }: ComponentProps<"div">) => (
    <div {...props}>{children}</div>
  ),
}));

vi.mock("~/components/ai-elements/response", () => ({
  MessageResponse: ({
    children,
    isAnimating,
    ...props
  }: ComponentProps<"div"> & { isAnimating?: boolean }) => (
    <div data-streaming={isAnimating || undefined} {...props}>
      {children}
    </div>
  ),
}));

vi.mock("~/components/ai-elements/suggestion", () => ({
  Suggestion: ({
    children,
    suggestion: _suggestion,
    variant: _variant,
    ...props
  }: ComponentProps<"button"> & {
    suggestion?: string;
    variant?: string;
  }) => <button {...props}>{children}</button>,
  Suggestions: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("~/components/layout/page-header", () => ({
  PageHeader: ({
    actions,
    description,
    title,
  }: {
    actions?: ReactNode;
    description?: ReactNode;
    title: ReactNode;
  }) => (
    <header>
      <h1>{title}</h1>
      <p>{description}</p>
      {actions}
    </header>
  ),
}));

vi.mock("~/components/ui/button", () => ({
  Button: ({
    children,
    size: _size,
    variant: _variant,
    ...props
  }: ComponentProps<"button"> & { size?: string; variant?: string }) => (
    <button {...props}>{children}</button>
  ),
}));

vi.mock("~/components/ui/card", () => ({
  Card: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  CardContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  CardDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
  CardHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  CardTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
}));

vi.mock("~/components/ui/error-boundary", () => ({
  RouteErrorBoundary: () => null,
}));

vi.mock("~/hooks/use-relative-time", () => ({
  useRelativeTimeFormatter: () => () => "just now",
}));

vi.mock("~/lib/database/db.server", () => ({
  db: { query: { documents: { findFirst: vi.fn() } } },
}));

vi.mock("~/lib/database/schema", () => ({ documents: {} }));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: () => en,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguage: vi.fn(),
}));

vi.mock("~/lib/i18n/meta", () => ({
  getMetaDictionary: () => en,
}));

vi.mock("~/lib/services/assistant-workspace.server", () => ({
  archiveAssistantSession: vi.fn(),
  createAssistantSessionRecord: vi.fn(),
  deleteAssistantSession: vi.fn(),
  ensureAssistantSession: vi.fn(),
  extractAssistantSnapshotSignals: vi.fn(),
  findNextTimelineEvent: vi.fn(),
  generatePromptSuggestions: vi.fn(),
  getAssistantThreadMessages: vi.fn(),
  listAssistantThreads: vi.fn(),
  slugifyId: (value: string) => value,
}));

vi.mock("~/lib/services/patient-context.server", () => ({
  ensureLatestSnapshot: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));

const loaderData = {
  threads: [
    {
      id: "session-1",
      status: "active" as const,
      sessionType: "patient" as const,
      contextVersion: 1,
      startedAt: "2026-08-08T12:00:00.000Z",
      lastActiveAt: "2026-08-08T12:00:00.000Z",
      title: "Current conversation",
      messagePreview: null,
      messageCount: 0,
    },
  ],
  activeSessionId: "session-1",
  messages: [],
  suggestions: [] as AssistantPromptSuggestion[],
  insights: {
    flaggedBiomarkers: 0,
    upcomingEvent: null,
    latestDocument: null,
  },
  userName: "Pat",
  metaTitle: "Assistant Workspace",
};

function renderWorkspace(data = loaderData) {
  return render(
    <I18nProvider dictionary={en} language="en">
      <AssistantWorkspaceRoute loaderData={data} />
    </I18nProvider>,
  );
}

function turnResponse(
  init: RequestInit,
  text: string,
  state: "complete" | "incomplete" | "interrupted" = "complete",
) {
  const operationId = JSON.parse(String(init.body)).messages[0].id;
  return new Response(
    encodeTurnFrame({ type: "text", text }) +
      (state === "interrupted"
        ? ""
        : encodeTurnFrame({
            type: "terminal",
            operationId,
            state,
            length: text.length,
          })),
    { headers: { "Content-Type": TURN_CONTENT_TYPE } },
  );
}

describe("assistant workspace reliability", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("keeps the emergency notice and restores a failed prompt for retry", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Temporarily unavailable" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockImplementationOnce(async (_, init) =>
        turnResponse(init, "Recovered answer"),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderWorkspace();

    expect(screen.getByRole("note").textContent).toContain("not monitored");
    expect(
      screen.getByRole("button", {
        name: "Archive Conversation: Current conversation",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Delete: Current conversation",
      }),
    ).toBeTruthy();
    const input = screen.getByRole("textbox", {
      name: en.dashboard.assistant.reliability.inputLabel,
    }) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "What should I do next?" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);

    const alert = await screen.findByRole("alert");
    expect(alert.getAttribute("data-response-state")).toBe("failed");
    expect(input.value).toBe("What should I do next?");

    fireEvent.click(
      screen.getByRole("button", {
        name: en.dashboard.assistant.reliability.retry,
      }),
    );

    await screen.findByText("Recovered answer");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(mocks.revalidate).toHaveBeenCalledOnce());
    expect(fetchMock.mock.calls[1]?.[1].body).toBe(
      fetchMock.mock.calls[0]?.[1].body,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input.value).toBe("");
    expect(screen.getAllByText("What should I do next?")).toHaveLength(1);
  });

  it("does not submit while confirming an IME candidate", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(async (_, init) =>
        turnResponse(init, "Answer received"),
      );
    vi.stubGlobal("fetch", fetchMock);
    renderWorkspace();
    const input = screen.getByRole("textbox", {
      name: en.dashboard.assistant.reliability.inputLabel,
    });
    fireEvent.change(input, { target: { value: "复诊记录" } });

    expect(fireEvent.keyDown(input, { key: "Enter", isComposing: true })).toBe(
      true,
    );
    expect(fireEvent.keyDown(input, { key: "Enter", keyCode: 229 })).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByText("Answer received");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("treats a nonempty EOF without a terminal as interrupted and recovers the same turn", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async (_, init) =>
        turnResponse(init, "Partial result", "interrupted"),
      )
      .mockImplementationOnce(async (_, init) =>
        turnResponse(init, "Complete result"),
      );
    vi.stubGlobal("fetch", fetchMock);
    renderWorkspace();
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "First question" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    expect(
      (await screen.findByRole("alert")).getAttribute("data-response-state"),
    ).toBe("incomplete");
    expect(mocks.revalidate).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", {
        name: en.dashboard.assistant.reliability.retry,
      }),
    );
    await screen.findByText("Complete result");
    expect(screen.queryByText("Partial result")).toBeNull();
    expect(fetchMock.mock.calls[1]?.[1].body).toBe(
      fetchMock.mock.calls[0]?.[1].body,
    );
  });

  it("distinguishes a confirmed incomplete result from a new generation", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(async (_, init) =>
        turnResponse(init, "Cut off", "incomplete"),
      )
      .mockImplementationOnce(async (_, init) =>
        turnResponse(init, "New result"),
      );
    vi.stubGlobal("fetch", fetchMock);
    renderWorkspace();
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "Try another" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    await screen.findByRole("alert");
    expect(mocks.revalidate).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", {
        name: en.supportWorkspace.summary.clinicalSummary.regenerate,
      }),
    );
    await screen.findByText("New result");
    expect(fetchMock.mock.calls[1]?.[1].body).not.toBe(
      fetchMock.mock.calls[0]?.[1].body,
    );
    expect(
      screen.getByText("Cut off").closest('[data-response-state="incomplete"]'),
    ).toBeTruthy();
  });

  it("labels persisted partial output after reload even with a newer turn", () => {
    const rows = ["incomplete", "complete"].map((state, index) => ({
      id: String(index),
      role: "assistant" as const,
      content: `Output ${index}`,
      createdAt: "2026-01-01",
      tokenEstimate: 1,
      responseState: state as "complete" | "incomplete",
    }));
    render(
      <I18nProvider dictionary={en} language="en">
        <AssistantWorkspaceRoute
          loaderData={{ ...loaderData, messages: rows }}
        />
      </I18nProvider>,
    );
    expect(
      screen.getByText("Output 0").closest('[data-response-state="incomplete"]')
        ?.textContent,
    ).toContain(en.dashboard.assistant.reliability.incompleteResponse);
    expect(
      screen.getByText("Output 1").closest('[data-response-state="complete"]'),
    ).toBeTruthy();
  });

  it("offers Stop during streaming and marks a cancelled answer incomplete", async () => {
    const encoder = new TextEncoder();
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      const signal = init?.signal;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode("Partial answer"));
          signal?.addEventListener("abort", () => {
            controller.error(new DOMException("Aborted", "AbortError"));
          });
        },
      });
      return Promise.resolve(new Response(body));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWorkspace();

    const input = screen.getByRole("textbox", {
      name: en.dashboard.assistant.reliability.inputLabel,
    }) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "Explain this result" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);

    await screen.findByText("Partial answer");
    fireEvent.click(
      screen.getByRole("button", {
        name: en.dashboard.assistant.reliability.stop,
      }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.getAttribute("data-response-state")).toBe("incomplete");
    expect(alert.textContent).toContain(
      en.dashboard.assistant.reliability.incompleteResponse,
    );
    expect(
      screen
        .getByText("Partial answer")
        .closest('[data-response-state="incomplete"]'),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: en.dashboard.assistant.reliability.retry,
      }),
    ).toBeTruthy();
  });

  it("fails a request that stalls before a response body and restores the draft", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("Aborted", "AbortError")),
          { once: true },
        );
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWorkspace();

    const input = screen.getByRole("textbox", {
      name: en.dashboard.assistant.reliability.inputLabel,
    }) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "Review my next steps" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    expect(fetchMock).toHaveBeenCalledOnce();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(ASSISTANT_INITIAL_RESPONSE_DEADLINE_MS);
    });

    const alert = screen.getByRole("alert");
    expect(alert.getAttribute("data-response-state")).toBe("failed");
    expect(alert.textContent).toContain(
      en.dashboard.assistant.toasts.sendFailed,
    );
    expect(input.value).toBe("Review my next steps");
    expect(
      screen.getByRole("button", {
        name: en.dashboard.assistant.reliability.retry,
      }),
    ).toBeTruthy();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("marks a partial response incomplete when the stream goes idle and restores the draft", async () => {
    vi.useFakeTimers();
    const encoder = new TextEncoder();
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      const body = new ReadableStream<Uint8Array>({
        start(streamController) {
          streamController.enqueue(encoder.encode("Partial medical context"));
          init?.signal?.addEventListener("abort", () => {
            streamController.error(new DOMException("Aborted", "AbortError"));
          });
        },
      });
      return Promise.resolve(new Response(body));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWorkspace();

    const input = screen.getByRole("textbox", {
      name: en.dashboard.assistant.reliability.inputLabel,
    }) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "Explain my report" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText("Partial medical context")).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(ASSISTANT_STREAM_IDLE_DEADLINE_MS);
    });

    const alert = screen.getByRole("alert");
    expect(alert.getAttribute("data-response-state")).toBe("incomplete");
    expect(alert.textContent).toContain(
      en.dashboard.assistant.reliability.incompleteResponse,
    );
    expect(
      screen
        .getByText("Partial medical context")
        .closest('[data-response-state="incomplete"]'),
    ).toBeTruthy();
    expect(input.value).toBe("Explain my report");
    expect(
      screen.getByRole("button", {
        name: en.dashboard.assistant.reliability.retry,
      }),
    ).toBeTruthy();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("puts quick prompts into the editable composer before sending", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const prompt = "Help me prepare three questions for my appointment.";

    renderWorkspace({
      ...loaderData,
      suggestions: [
        {
          id: "visit-prep",
          category: "care",
          title: "Prepare for my visit",
          prompt,
        },
      ],
    });

    fireEvent.click(screen.getByRole("button", { name: prompt }));

    const input = screen.getByRole("textbox", {
      name: en.dashboard.assistant.reliability.inputLabel,
    }) as HTMLTextAreaElement;
    expect(input.value).toBe(prompt);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
