import type { File as GeminiFile } from "@google/genai";
import { requestBudget } from "./provider-budget";

const endpoint = "https://generativelanguage.googleapis.com";
const chunkBytes = 8 * 1024 * 1024;
type Budget = { deadline: number; assertCurrent(): Promise<void> };

/** The SDK does not forward a Files upload's request options to each chunk. */
export async function uploadWithinDocumentBudget(
  buffer: ArrayBuffer,
  mimeType: string,
  apiKey: string,
  budget: Budget,
) {
  const send = async (
    url: string,
    headers: Record<string, string>,
    body: BodyInit,
  ) => {
    await budget.assertCurrent();
    const response = await fetch(url, {
      method: "POST",
      redirect: "manual",
      headers,
      body,
      signal: requestBudget(budget).abortSignal,
    });
    if (!response.ok)
      throw Object.assign(new Error("document_file_upload_failed"), {
        status: response.status,
        headers: response.headers,
      });
    return response;
  };
  const session = await send(
    endpoint + "/upload/v1beta/files",
    {
      "x-goog-api-key": apiKey,
      "content-type": "application/json",
      "x-goog-upload-protocol": "resumable",
      "x-goog-upload-command": "start",
      "x-goog-upload-header-content-length": String(buffer.byteLength),
      "x-goog-upload-header-content-type": mimeType,
    },
    JSON.stringify({ file: { display_name: "document" } }),
  );
  const url = session.headers.get("x-goog-upload-url");
  if (!url || new URL(url).origin !== endpoint)
    throw new Error("document_file_upload_session_invalid");
  for (let offset = 0; offset < buffer.byteLength; offset += chunkBytes) {
    const length = Math.min(chunkBytes, buffer.byteLength - offset);
    const final = offset + length === buffer.byteLength;
    const response = await send(
      url,
      {
        "x-goog-upload-offset": String(offset),
        "x-goog-upload-command": final ? "upload, finalize" : "upload",
        "content-type": mimeType,
      },
      new Uint8Array(buffer, offset, length),
    );
    if (final) {
      const { file } = await response.json<{ file?: GeminiFile }>();
      if (
        response.headers.get("x-goog-upload-status") !== "final" ||
        !file?.name ||
        !file.uri
      )
        throw new Error("document_file_upload_incomplete");
      return file;
    }
    if (response.headers.get("x-goog-upload-status") !== "active")
      throw new Error("document_file_upload_interrupted");
  }
  throw new Error("document_file_empty");
}
