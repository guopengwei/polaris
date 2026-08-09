import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useVoiceDictation } from "~/hooks/use-voice-dictation";

const { mockGoogleGenAI, stopTrack, closeSession, sendRealtimeInput } =
  vi.hoisted(() => ({
    mockGoogleGenAI: vi.fn(),
    stopTrack: vi.fn(),
    closeSession: vi.fn(),
    sendRealtimeInput: vi.fn(),
  }));

let liveCallbacks: {
  onmessage?: (message: unknown) => void;
  onerror?: (error: Error) => void;
  onclose?: () => void;
} = {};
let audioProcess:
  | ((event: { inputBuffer: { getChannelData: () => Float32Array } }) => void)
  | null = null;
const closeAudioContext = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: mockGoogleGenAI.mockImplementation(function GoogleGenAI() {
    return {
      live: {
        connect: vi.fn(async ({ callbacks }) => {
          liveCallbacks = callbacks;
          return {
            sendRealtimeInput,
            close: closeSession,
          };
        }),
      },
    };
  }),
  Modality: {
    AUDIO: "AUDIO",
  },
}));

function installAudioContextMock() {
  const source = {
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  const gain = {
    gain: { value: 1 },
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  const processor = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    get onaudioprocess() {
      return audioProcess;
    },
    set onaudioprocess(callback:
      | ((event: {
          inputBuffer: { getChannelData: () => Float32Array };
        }) => void)
      | null,) {
      audioProcess = callback;
    },
  };

  class MockAudioContext {
    destination = {};
    sampleRate = 48_000;

    close = closeAudioContext;

    createMediaStreamSource = vi.fn(() => source);
    createScriptProcessor = vi.fn(() => processor);
    createGain = vi.fn(() => gain);
  }

  Object.defineProperty(globalThis, "AudioContext", {
    configurable: true,
    value: MockAudioContext,
  });
}

describe("useVoiceDictation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    liveCallbacks = {};
    audioProcess = null;
    closeAudioContext.mockReset();
    stopTrack.mockReset();
    closeSession.mockReset();
    sendRealtimeInput.mockReset();
    globalThis.fetch = vi.fn(async () =>
      Response.json({
        status: "success",
        token: "ephemeral-token",
        model: "gemini-3.1-flash-live-preview",
        language: "en",
        expiresAt: "2026-06-01T00:30:00.000Z",
      }),
    ) as typeof fetch;
    Object.defineProperty(globalThis.navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => ({
          getTracks: () => [{ stop: stopTrack }],
        })),
      },
    });
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    installAudioContextMock();
  });

  it("moves through listening and stopped states with transcript in memory", async () => {
    const { result } = renderHook(() => useVoiceDictation());

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.status).toBe("listening");

    act(() => {
      liveCallbacks.onmessage?.({
        serverContent: {
          inputTranscription: { text: "Fatigue after treatment." },
        },
      });
    });

    await act(async () => {
      await result.current.stop();
    });

    expect(result.current.status).toBe("stopped");
    expect(result.current.transcript).toBe("Fatigue after treatment.");
    expect(stopTrack).toHaveBeenCalled();
    expect(closeSession).toHaveBeenCalled();
  });

  it("streams microphone audio as in-memory PCM chunks", async () => {
    const { result } = renderHook(() => useVoiceDictation());

    await act(async () => {
      await result.current.start();
    });
    act(() => {
      audioProcess?.({
        inputBuffer: {
          getChannelData: () => new Float32Array([0, 0.5, -0.5]),
        },
      });
    });

    expect(sendRealtimeInput).toHaveBeenCalledWith({
      audio: {
        data: expect.any(String),
        mimeType: "audio/pcm;rate=16000",
      },
    });
  });

  it("cancels and clears in-memory transcript", async () => {
    const { result } = renderHook(() => useVoiceDictation());

    await act(async () => {
      await result.current.start();
    });
    act(() => {
      liveCallbacks.onmessage?.({
        serverContent: {
          inputTranscription: { text: "Temporary transcript." },
        },
      });
      result.current.cancel();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.transcript).toBe("");
    expect(stopTrack).toHaveBeenCalled();
    expect(closeSession).toHaveBeenCalled();
  });

  it("surfaces microphone errors without throwing", async () => {
    Object.defineProperty(globalThis.navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => {
          throw new DOMException("Denied", "NotAllowedError");
        }),
      },
    });

    const { result } = renderHook(() => useVoiceDictation());

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("microphone-unavailable");
  });

  it("closes every microphone resource when the hook unmounts", async () => {
    const { result, unmount } = renderHook(() => useVoiceDictation());

    await act(async () => {
      await result.current.start();
    });
    expect(result.current.status).toBe("listening");

    unmount();

    expect(audioProcess).toBeNull();
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(closeSession).toHaveBeenCalledOnce();
    expect(closeAudioContext).toHaveBeenCalledOnce();
  });

  it("stops streaming when the page becomes hidden", async () => {
    const { result } = renderHook(() => useVoiceDictation());

    await act(async () => {
      await result.current.start();
    });
    const staleAudioProcess = audioProcess;
    sendRealtimeInput.mockClear();

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(result.current.status).toBe("stopped");
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(closeSession).toHaveBeenCalledOnce();
    expect(sendRealtimeInput).toHaveBeenCalledWith({ audioStreamEnd: true });

    act(() => {
      staleAudioProcess?.({
        inputBuffer: {
          getChannelData: () => new Float32Array([0.25]),
        },
      });
    });
    expect(sendRealtimeInput).not.toHaveBeenCalledWith({
      audio: expect.anything(),
    });
  });

  it("stops streaming on pagehide", async () => {
    const { result } = renderHook(() => useVoiceDictation());

    await act(async () => {
      await result.current.start();
    });
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });

    expect(result.current.status).toBe("stopped");
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(closeSession).toHaveBeenCalledOnce();
  });

  it("stops a late microphone stream resolved after unmount", async () => {
    let resolveStream: ((stream: MediaStream) => void) | undefined;
    const pendingStream = new Promise<MediaStream>((resolve) => {
      resolveStream = resolve;
    });
    const getUserMedia = vi.fn(() => pendingStream);
    Object.defineProperty(globalThis.navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    const lateStopTrack = vi.fn();
    const { result, unmount } = renderHook(() => useVoiceDictation());

    let startPromise: Promise<void> | undefined;
    act(() => {
      startPromise = result.current.start();
    });
    expect(result.current.status).toBe("requesting-permission");

    unmount();
    resolveStream?.({
      getTracks: () => [{ stop: lateStopTrack }],
    } as unknown as MediaStream);
    await startPromise;

    expect(lateStopTrack).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not let a stale start clean up a newer listening session", async () => {
    let resolveFirstToken: ((response: Response) => void) | undefined;
    const firstTokenResponse = new Promise<Response>((resolve) => {
      resolveFirstToken = resolve;
    });
    const tokenPayload = {
      status: "success",
      token: "ephemeral-token",
      model: "gemini-3.1-flash-live-preview",
      language: "en",
      expiresAt: "2026-06-01T00:30:00.000Z",
    };
    globalThis.fetch = vi
      .fn()
      .mockImplementationOnce(() => firstTokenResponse)
      .mockResolvedValueOnce(Response.json(tokenPayload)) as typeof fetch;
    const firstTrackStop = vi.fn();
    const secondTrackStop = vi.fn();
    const getUserMedia = vi
      .fn()
      .mockResolvedValueOnce({
        getTracks: () => [{ stop: firstTrackStop }],
      })
      .mockResolvedValueOnce({
        getTracks: () => [{ stop: secondTrackStop }],
      });
    Object.defineProperty(globalThis.navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    const { result } = renderHook(() => useVoiceDictation());

    let firstStart: Promise<void> | undefined;
    act(() => {
      firstStart = result.current.start();
    });
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());

    await act(async () => {
      await result.current.start();
    });
    expect(result.current.status).toBe("listening");
    expect(firstTrackStop).toHaveBeenCalledOnce();
    expect(secondTrackStop).not.toHaveBeenCalled();

    resolveFirstToken?.(Response.json(tokenPayload));
    await firstStart;

    expect(result.current.status).toBe("listening");
    expect(secondTrackStop).not.toHaveBeenCalled();
    expect(closeSession).not.toHaveBeenCalled();
  });
});
