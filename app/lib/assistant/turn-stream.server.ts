import type {
  FinishReason,
  LanguageModelUsage,
  TextStreamPart,
  ToolSet,
} from "ai";
import {
  encodeTurnFrame,
  TURN_CONTENT_TYPE,
  type TurnFrame,
  type TurnState,
} from "./turn-stream";

function turnHeaders(escalated = false) {
  return {
    "Cache-Control": "private, no-store, max-age=0",
    "Content-Type": `${TURN_CONTENT_TYPE}; charset=utf-8`,
    "X-Polaris-Safety-Status": escalated ? "escalated" : "screened-non-acute",
  };
}

export function storedTurnResponse(
  operationId: string,
  text: string,
  state: TurnState,
  escalated = false,
) {
  return new Response(
    encodeTurnFrame({ type: "text", text }) +
      encodeTurnFrame({
        type: "terminal",
        operationId,
        length: text.length,
        state,
      }),
    { headers: turnHeaders(escalated) },
  );
}

export function streamAssistantTurn<Tools extends ToolSet>(
  source: AsyncIterable<TextStreamPart<Tools>>,
  operationId: string,
  persist: (outcome: {
    text: string;
    finishReason: FinishReason;
    usage?: LanguageModelUsage;
    state: TurnState;
  }) => Promise<void>,
) {
  let cancelled = false;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (frame: TurnFrame) => {
        if (!cancelled)
          controller.enqueue(encoder.encode(encodeTurnFrame(frame)));
      };
      let text = "";
      let terminal:
        | { finishReason: FinishReason; totalUsage: LanguageModelUsage }
        | undefined;
      try {
        for await (const part of source) {
          if (
            cancelled ||
            terminal ||
            part.type === "error" ||
            part.type === "abort"
          ) {
            terminal = undefined;
            break;
          }
          if (part.type === "text-delta") {
            text += part.text;
            emit({ type: "text", text: part.text });
          }
          if (part.type === "finish") terminal = part;
        }
      } catch {
        terminal = undefined;
      }
      const finishReason =
        !cancelled && terminal ? terminal.finishReason : "error";
      const state =
        finishReason === "stop" && text.trim() ? "complete" : "incomplete";
      // A storage failure must error the stream; never emit an uncommitted receipt.
      await persist({ text, finishReason, usage: terminal?.totalUsage, state });
      emit({ type: "terminal", operationId, length: text.length, state });
      if (!cancelled) controller.close();
    },
    cancel() {
      cancelled = true;
    },
  });
  return new Response(stream, { headers: turnHeaders() });
}
