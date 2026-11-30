import type { DocumentMutationResponse } from "~/types/documents";

type UploadResponse = {
  body: DocumentMutationResponse | null;
  parseError?: unknown;
  status: number;
  statusText: string;
};

export function createUploadRequest(callbacks: {
  onProgress(percent: number): void;
  onResponse(response: UploadResponse): void;
  onFailure(reason?: unknown): void;
  onSettled(): void;
}) {
  const xhr = new XMLHttpRequest();
  let settled = false;
  function finish(effect: () => void) {
    if (settled) return;
    settled = true;
    try {
      effect();
    } finally {
      callbacks.onSettled();
    }
  }
  xhr.upload.addEventListener("progress", (event) => {
    if (!settled && event.lengthComputable && event.total > 0)
      callbacks.onProgress(Math.round((event.loaded / event.total) * 100));
  });
  xhr.addEventListener("load", () =>
    finish(() =>
      callbacks.onResponse({
        ...safeParseDocumentResponse(xhr),
        status: xhr.status,
        statusText: xhr.statusText,
      }),
    ),
  );
  xhr.addEventListener("error", () => finish(() => callbacks.onFailure()));
  xhr.addEventListener("abort", () => finish(() => callbacks.onFailure()));
  return {
    send(endpoint: string, form: FormData) {
      try {
        xhr.open("POST", endpoint);
        xhr.send(form);
      } catch (error) {
        finish(() => callbacks.onFailure(error));
      }
    },
    abort() {
      xhr.abort();
    },
  };
}
function safeParseDocumentResponse(xhr: XMLHttpRequest): {
  body: DocumentMutationResponse | null;
  parseError?: unknown;
} {
  if (xhr.response && typeof xhr.response === "object") {
    return decodeResponse(xhr.response);
  }

  const canReadResponseText = !xhr.responseType || xhr.responseType === "text";
  if (!canReadResponseText) {
    return {
      body: null,
      parseError: new Error(`Unsupported responseType: ${xhr.responseType}`),
    };
  }

  const text =
    typeof xhr.responseText === "string" ? xhr.responseText.trim() : "";
  if (!text || text === "undefined") {
    return { body: null };
  }

  try {
    return decodeResponse(JSON.parse(text));
  } catch (error) {
    return { body: null, parseError: error };
  }
}

function decodeResponse(value: unknown): {
  body: DocumentMutationResponse | null;
  parseError?: unknown;
} {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const data = value as Record<string, unknown>;
    const validText = [
      "status",
      "message",
      "traceId",
      "existingDocumentId",
      "submissionReference",
      "submittedAt",
    ].every((name) => data[name] == null || typeof data[name] === "string");
    if (
      validText &&
      (data.warnings == null ||
        (Array.isArray(data.warnings) &&
          data.warnings.every((warning) => typeof warning === "string")))
    ) {
      return { body: data as DocumentMutationResponse };
    }
  }
  return {
    body: null,
    parseError: new Error("Invalid document upload response"),
  };
}
