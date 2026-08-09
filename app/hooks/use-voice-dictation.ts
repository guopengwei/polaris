import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceDictationStatus =
  | "idle"
  | "requesting-permission"
  | "connecting"
  | "listening"
  | "stopping"
  | "stopped"
  | "error";

export type VoiceDictationError =
  | "microphone-unavailable"
  | "token-unavailable"
  | "connection-failed"
  | "not-supported";

type LiveTokenResponse = {
  status: "success";
  token: string;
  model: string;
  language: string;
  expiresAt: string;
};

type RealtimeAudioInput = {
  audio?: {
    data: string;
    mimeType: string;
  };
  audioStreamEnd?: boolean;
};

type LiveSession = {
  sendRealtimeInput?: (input: RealtimeAudioInput) => void;
  close: () => void;
};

type AudioContextConstructor = new (
  options?: AudioContextOptions,
) => AudioContext;

type AudioPipeline = {
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  processor: ScriptProcessorNode;
  gain: GainNode;
};

const TARGET_AUDIO_SAMPLE_RATE = 16_000;
const AUDIO_BUFFER_SIZE = 4096;
const PCM_MIME_TYPE = "audio/pcm;rate=16000";

function extractInputTranscript(message: unknown): string | null {
  const candidate = message as {
    serverContent?: {
      inputTranscription?: {
        text?: string;
      };
    };
  };
  const text = candidate.serverContent?.inputTranscription?.text;
  return typeof text === "string" ? text : null;
}

async function fetchLiveToken(signal: AbortSignal): Promise<LiveTokenResponse> {
  const response = await fetch("/api/voice/live-token", {
    method: "POST",
    signal,
  });
  if (!response.ok) {
    throw new Error("token-unavailable");
  }
  const payload = (await response.json()) as LiveTokenResponse;
  if (payload.status !== "success" || !payload.token || !payload.model) {
    throw new Error("token-unavailable");
  }
  return payload;
}

function getAudioContextConstructor(): AudioContextConstructor | null {
  const scope = globalThis as typeof globalThis & {
    webkitAudioContext?: AudioContextConstructor;
  };
  return scope.AudioContext ?? scope.webkitAudioContext ?? null;
}

function downsampleAudio(
  input: Float32Array,
  inputSampleRate: number,
): Float32Array {
  if (inputSampleRate === TARGET_AUDIO_SAMPLE_RATE) {
    return input;
  }

  const ratio = inputSampleRate / TARGET_AUDIO_SAMPLE_RATE;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(outputLength);

  for (let outputIndex = 0; outputIndex < outputLength; outputIndex += 1) {
    const start = Math.floor(outputIndex * ratio);
    const end = Math.min(input.length, Math.floor((outputIndex + 1) * ratio));
    let sum = 0;
    let count = 0;

    for (let inputIndex = start; inputIndex < end; inputIndex += 1) {
      sum += input[inputIndex] ?? 0;
      count += 1;
    }

    output[outputIndex] = count > 0 ? sum / count : 0;
  }

  return output;
}

function encodePcm16Base64(input: Float32Array): string {
  const samples = new Int16Array(input.length);
  for (let index = 0; index < input.length; index += 1) {
    const sample = Math.max(-1, Math.min(1, input[index] ?? 0));
    samples[index] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }

  const bytes = new Uint8Array(samples.buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function toRealtimeAudio(input: Float32Array, sampleRate: number) {
  const downsampled = downsampleAudio(input, sampleRate);
  return {
    data: encodePcm16Base64(downsampled),
    mimeType: PCM_MIME_TYPE,
  };
}

function mapStartError(caught: unknown): VoiceDictationError {
  if (caught instanceof Error) {
    if (caught.message === "token-unavailable") {
      return "token-unavailable";
    }
    if (caught.message === "connection-failed") {
      return "connection-failed";
    }
    if (caught.message === "not-supported") {
      return "not-supported";
    }
  }
  return "microphone-unavailable";
}

export function useVoiceDictation() {
  const [status, setStatus] = useState<VoiceDictationStatus>("idle");
  const [error, setError] = useState<VoiceDictationError | null>(null);
  const [transcript, setTranscript] = useState("");
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<LiveSession | null>(null);
  const audioPipelineRef = useRef<AudioPipeline | null>(null);
  const tokenRequestRef = useRef<AbortController | null>(null);
  const operationIdRef = useRef(0);
  const mountedRef = useRef(false);

  const cleanup = useCallback(
    ({ signalAudioEnd = false }: { signalAudioEnd?: boolean } = {}) => {
      tokenRequestRef.current?.abort();
      tokenRequestRef.current = null;

      const pipeline = audioPipelineRef.current;
      audioPipelineRef.current = null;
      if (pipeline) {
        pipeline.processor.onaudioprocess = null;
        for (const node of [
          pipeline.source,
          pipeline.processor,
          pipeline.gain,
        ]) {
          try {
            node.disconnect();
          } catch {
            // The browser may already have disconnected this audio node.
          }
        }
        try {
          void Promise.resolve(pipeline.context.close()).catch(() => undefined);
        } catch {
          // The audio context may already be closed.
        }
      }

      const session = sessionRef.current;
      sessionRef.current = null;
      if (session) {
        if (signalAudioEnd) {
          try {
            session.sendRealtimeInput?.({ audioStreamEnd: true });
          } catch {
            // Closing the session below is sufficient if the end signal fails.
          }
        }
        try {
          session.close();
        } catch {
          // The live session may already be closed.
        }
      }

      const stream = streamRef.current;
      streamRef.current = null;
      for (const track of stream?.getTracks() ?? []) {
        try {
          track.stop();
        } catch {
          // The media track may already be stopped.
        }
      }
    },
    [],
  );

  const startAudioPipeline = useCallback(
    (
      stream: MediaStream,
      session: LiveSession,
      isOperationActive: () => boolean,
    ) => {
      const AudioContextClass = getAudioContextConstructor();
      if (!AudioContextClass) {
        throw new Error("not-supported");
      }

      const context = new AudioContextClass({
        sampleRate: TARGET_AUDIO_SAMPLE_RATE,
      });
      let source: MediaStreamAudioSourceNode | null = null;
      let processor: ScriptProcessorNode | null = null;
      let gain: GainNode | null = null;

      try {
        source = context.createMediaStreamSource(stream);
        processor = context.createScriptProcessor(AUDIO_BUFFER_SIZE, 1, 1);
        gain = context.createGain();
        gain.gain.value = 0;

        processor.onaudioprocess = (event) => {
          if (
            !isOperationActive() ||
            sessionRef.current !== session ||
            (typeof document !== "undefined" &&
              document.visibilityState === "hidden")
          ) {
            return;
          }
          const input = event.inputBuffer.getChannelData(0);
          session.sendRealtimeInput?.({
            audio: toRealtimeAudio(input, context.sampleRate),
          });
        };

        audioPipelineRef.current = { context, source, processor, gain };
        source.connect(processor);
        processor.connect(gain);
        gain.connect(context.destination);
      } catch (caught) {
        if (audioPipelineRef.current?.context === context) {
          audioPipelineRef.current = null;
        }
        if (processor) {
          processor.onaudioprocess = null;
        }
        for (const node of [source, processor, gain]) {
          try {
            node?.disconnect();
          } catch {
            // A partially initialized node may not be connected yet.
          }
        }
        try {
          void Promise.resolve(context.close()).catch(() => undefined);
        } catch {
          // The context may have failed while it was being initialized.
        }
        throw caught;
      }
    },
    [],
  );

  const start = useCallback(async () => {
    if (!mountedRef.current) {
      return;
    }

    operationIdRef.current += 1;
    const operationId = operationIdRef.current;
    cleanup();
    setError(null);
    setTranscript("");

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError("not-supported");
      setStatus("error");
      return;
    }

    if (!getAudioContextConstructor()) {
      setError("not-supported");
      setStatus("error");
      return;
    }

    const isOperationActive = () =>
      mountedRef.current &&
      operationIdRef.current === operationId &&
      (typeof document === "undefined" ||
        document.visibilityState !== "hidden");

    try {
      setStatus("requesting-permission");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isOperationActive()) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }
      streamRef.current = stream;

      setStatus("connecting");
      const tokenRequest = new AbortController();
      tokenRequestRef.current = tokenRequest;
      const token = await fetchLiveToken(tokenRequest.signal);
      if (tokenRequestRef.current === tokenRequest) {
        tokenRequestRef.current = null;
      }
      if (!isOperationActive()) {
        return;
      }
      const { GoogleGenAI, Modality } = await import("@google/genai");
      if (!isOperationActive()) {
        return;
      }
      const ai = new GoogleGenAI({
        apiKey: token.token,
        httpOptions: { apiVersion: "v1alpha" },
      });
      const session = (await ai.live.connect({
        model: token.model,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
        },
        callbacks: {
          onmessage: (message) => {
            if (!isOperationActive()) return;
            const text = extractInputTranscript(message);
            if (!text) return;
            setTranscript((current) => `${current}${text}`.trimStart());
          },
          onerror: () => {
            if (!isOperationActive()) return;
            operationIdRef.current += 1;
            cleanup();
            if (!mountedRef.current) return;
            setError("connection-failed");
            setStatus("error");
          },
          onclose: () => {
            if (!isOperationActive()) return;
            operationIdRef.current += 1;
            cleanup();
            if (mountedRef.current) {
              setStatus("stopped");
            }
          },
        },
      })) as LiveSession;
      if (!isOperationActive()) {
        try {
          session.close();
        } catch {
          // The session may have closed while the connection was resolving.
        }
        return;
      }
      sessionRef.current = session;
      startAudioPipeline(stream, session, isOperationActive);
      setStatus("listening");
    } catch (caught) {
      if (!isOperationActive()) {
        return;
      }
      operationIdRef.current += 1;
      cleanup();
      if (!mountedRef.current) return;
      setError(mapStartError(caught));
      setStatus("error");
    }
  }, [cleanup, startAudioPipeline]);

  const stop = useCallback(async () => {
    operationIdRef.current += 1;
    if (mountedRef.current) {
      setStatus("stopping");
    }
    cleanup({ signalAudioEnd: true });
    if (mountedRef.current) {
      setStatus("stopped");
    }
  }, [cleanup]);

  const cancel = useCallback(() => {
    operationIdRef.current += 1;
    cleanup();
    if (!mountedRef.current) return;
    setTranscript("");
    setError(null);
    setStatus("idle");
  }, [cleanup]);

  useEffect(() => {
    mountedRef.current = true;

    const suspendForPageTransition = () => {
      operationIdRef.current += 1;
      cleanup({ signalAudioEnd: true });
      if (!mountedRef.current) return;
      setStatus((current) =>
        current === "requesting-permission" ||
        current === "connecting" ||
        current === "listening" ||
        current === "stopping"
          ? "stopped"
          : current,
      );
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        suspendForPageTransition();
      }
    };

    window.addEventListener("pagehide", suspendForPageTransition);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      mountedRef.current = false;
      operationIdRef.current += 1;
      window.removeEventListener("pagehide", suspendForPageTransition);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cleanup();
    };
  }, [cleanup]);

  return {
    status,
    error,
    transcript,
    isListening: status === "listening",
    start,
    stop,
    cancel,
  };
}
