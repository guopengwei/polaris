type Turn = { role: "user" | "assistant"; content: string; acute: number };
export function assistantContext(
  records: string[],
  turns: Turn[],
  message: string,
) {
  const history = turns
    .filter((t) => !t.acute)
    .slice(-20)
    .map(({ role, content }) => ({ role, content }));
  const result = { records, history, message: message.trim() };
  const encoder = new TextEncoder();
  while (encoder.encode(JSON.stringify(result)).length > 65536) {
    if (!history.length) return null;
    history.splice(0, 2);
  }
  return result;
}
