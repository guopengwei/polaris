// NDJSON keeps model text opaque: a model-supplied line can never be a receipt.
export const TURN_CONTENT_TYPE = "application/x-ndjson";

export type TurnState = "complete" | "incomplete";

export type TurnFrame =
  | { type: "text"; text: string }
  | { type: "terminal"; operationId: string; length: number; state: TurnState };

export function encodeTurnFrame(frame: TurnFrame) {
  return `${JSON.stringify(frame)}\n`;
}

export async function readAssistantTurn(
  response: Response,
  operationId: string,
  onDelta: (text: string) => void,
): Promise<TurnState> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("missing_assistant_stream");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const framed =
    response.headers.get("content-type")?.split(";")[0]?.trim() ===
    TURN_CONTENT_TYPE;
  let pending = "";
  let length = 0;
  let terminal: TurnState | undefined;
  try {
    while (true) {
      const { done, value } = await reader.read();
      const chunk = decoder.decode(value, { stream: !done });
      if (!framed) {
        // A plain-text response from an older worker can be shown as a
        // fragment, but it cannot establish a completed turn.
        if (chunk) onDelta(chunk);
      } else {
        const lines = (pending + chunk).split("\n");
        pending = lines.pop() ?? "";
        for (const line of lines) {
          const frame = JSON.parse(line) as TurnFrame;
          if (terminal) throw new Error("trailing_assistant_frame");
          if (frame.type === "text" && typeof frame.text === "string") {
            length += frame.text.length;
            if (frame.text) onDelta(frame.text);
          } else if (
            frame.type === "terminal" &&
            frame.operationId === operationId &&
            frame.length === length &&
            (frame.state === "incomplete" ||
              (frame.state === "complete" && length > 0))
          ) {
            terminal = frame.state;
          } else throw new Error("invalid_assistant_frame");
        }
      }
      if (done) break;
    }
    if (pending || !terminal) throw new Error("missing_assistant_terminal");
    return terminal;
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}
