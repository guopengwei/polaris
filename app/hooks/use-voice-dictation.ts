import { useCallback, useRef, useState } from "react";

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

async function fetchLiveToken(): Promise<LiveTokenResponse> {
  const response = await fetch("/api/voice/live-token", { method: "POST" });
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

  const cleanup = useCallback(() => {
    const pipeline = audioPipelineRef.current;
    if (pipeline) {
      pipeline.processor.onaudioprocess = null;
      pipeline.source.disconnect();
      pipeline.processor.disconnect();
      pipeline.gain.disconnect();
      void pipeline.context.close();
      audioPipelineRef.current = null;
    }

    sessionRef.current?.close();
    sessionRef.current = null;

    for (const track of streamRef.current?.getTracks() ?? []) {
      track.stop();
    }
    streamRef.current = null;
  }, []);

  const startAudioPipeline = useCallback(
    (stream: MediaStream, session: LiveSession) => {
      const AudioContextClass = getAudioContextConstructor();
      if (!AudioContextClass) {
        throw new Error("not-supported");
      }

      const context = new AudioContextClass({
        sampleRate: TARGET_AUDIO_SAMPLE_RATE,
      });
      const source = context.createMediaStreamSource(stream);
      const processor = context.createScriptProcessor(AUDIO_BUFFER_SIZE, 1, 1);
      const gain = context.createGain();
      gain.gain.value = 0;

      processor.onaudioprocess = (event) => {
        const input = event.inputBuffer.getChannelData(0);
        session.sendRealtimeInput?.({
          audio: toRealtimeAudio(input, context.sampleRate),
        });
      };

      source.connect(processor);
      processor.connect(gain);
      gain.connect(context.destination);
      audioPipelineRef.current = { context, source, processor, gain };
    },
    [],
  );

  const start = useCallback(async () => {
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

    cleanup();

    try {
      setStatus("requesting-permission");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      setStatus("connecting");
      const token = await fetchLiveToken();
      const { GoogleGenAI, Modality } = await import("@google/genai");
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
            const text = extractInputTranscript(message);
            if (!text) return;
            setTranscript((current) => `${current}${text}`.trimStart());
          },
          onerror: () => {
            setError("connection-failed");
            setStatus("error");
            cleanup();
          },
          onclose: () => {
            setStatus((current) =>
              current === "listening" || current === "stopping"
                ? "stopped"
                : current,
            );
          },
        },
      })) as LiveSession;
      sessionRef.current = session;
      startAudioPipeline(stream, session);
      setStatus("listening");
    } catch (caught) {
      cleanup();
      setError(mapStartError(caught));
      setStatus("error");
    }
  }, [cleanup, startAudioPipeline]);

  const stop = useCallback(async () => {
    setStatus("stopping");
    sessionRef.current?.sendRealtimeInput?.({ audioStreamEnd: true });
    cleanup();
    setStatus("stopped");
  }, [cleanup]);

  const cancel = useCallback(() => {
    cleanup();
    setTranscript("");
    setError(null);
    setStatus("idle");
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
