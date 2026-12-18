import { sessionChanged, viewHeader } from "~/lib/v2/session-view";

export const maxParallel = 3;
export type Problem =
  | "empty"
  | "size"
  | "type"
  | "text"
  | "dimensions"
  | "image"
  | "pdf"
  | "access"
  | "conflict"
  | "request"
  | "connection"
  | "busy";
export function canRetry(problem?: Problem) {
  return (
    problem === "request" || problem === "connection" || problem === "busy"
  );
}
export function checkFile(file: File): Problem | undefined {
  if (!file.size) return "empty";
  if (file.type === "text/plain") return file.size > 16000 ? "text" : undefined;
  if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type))
    return "type";
  if (file.size > 5 * 1024 * 1024) return "size";
}
export type Transfer = {
  key: string;
  name: string;
  size: number;
  file?: File;
  progress?: number;
  state: "selected" | "queued" | "sending" | "received" | "error";
  problem?: Problem;
  id?: string;
};
export function enqueue(file: File, start: boolean): Transfer {
  const problem = checkFile(file);
  return {
    key: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    file: problem ? undefined : file,
    problem,
    state: problem ? "error" : start ? "queued" : "selected",
  };
}

export function sendRecord(
  endpoint: string,
  tag: string,
  key: string,
  file: File,
  progress: (percent: number) => void,
  finish: (result: { id: string } | { problem: Problem }) => void,
) {
  const xhr = new XMLHttpRequest();
  const failed = (problem: Problem) => finish({ problem });
  const body = new FormData();
  body.set("key", key);
  body.set("file", file);
  // Match useViewPost's session fence while using upload progress events.
  if (
    !tag ||
    !endpoint.startsWith("/") ||
    new URL(endpoint, location.origin).origin !== location.origin
  )
    throw new Error("Missing page context");
  xhr.open("POST", endpoint);
  xhr.setRequestHeader(viewHeader, tag);
  xhr.timeout = 180000;
  xhr.responseType = "json";
  xhr.upload.onprogress = (e) => {
    if (e.lengthComputable && e.total)
      progress(Math.floor((100 * e.loaded) / e.total));
  };
  xhr.onerror = xhr.ontimeout = () => failed("connection");
  xhr.onload = () => {
    if (xhr.status === 401 || xhr.status === 412) {
      location.replace(sessionChanged);
      return;
    }
    if (xhr.status === 403 || xhr.status === 404) return failed("access");
    if (xhr.status === 409) return failed("conflict");
    if (xhr.status === 413) return failed("size");
    if (xhr.status === 400) {
      const code = xhr.response?.error;
      if (
        code === "dimensions" ||
        code === "image" ||
        code === "pdf" ||
        code === "text" ||
        code === "type"
      )
        return failed(code);
      return failed("request");
    }
    if (xhr.status === 429 || xhr.status >= 500) return failed("busy");
    if (
      xhr.status !== 200 ||
      typeof xhr.response?.id !== "string" ||
      !xhr.response.id
    )
      return failed("connection");
    finish({ id: xhr.response.id });
  };
  xhr.send(body);
  return xhr;
}
