import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

const DEFAULT_BASE_URL = "http://127.0.0.1:8787";
const {
  TARGET_BASE_URL = DEFAULT_BASE_URL,
  DURATION_SECONDS = "60",
  CONCURRENCY = "8",
  AUTH_BEARER_TOKEN,
} = process.env;

const durationSeconds = Number(DURATION_SECONDS);
const concurrency = Number(CONCURRENCY);
if (Number.isNaN(durationSeconds) || durationSeconds <= 0) {
  console.error("DURATION_SECONDS must be a positive number");
  process.exit(1);
}
if (Number.isNaN(concurrency) || concurrency <= 0) {
  console.error("CONCURRENCY must be a positive integer");
  process.exit(1);
}

/** @type {{ total: number; successes: number; failures: number; durations: number[]; errorSamples: Map<string, number>; }} */
const stats = {
  total: 0,
  successes: 0,
  failures: 0,
  durations: [],
  errorSamples: new Map(),
};

let cancelled = false;
process.on("SIGINT", () => {
  cancelled = true;
  console.warn(
    "Received SIGINT – finishing in-flight requests before exiting…",
  );
});

async function workerLoop(workerId) {
  const endTime = Date.now() + durationSeconds * 1000;
  while (!cancelled && Date.now() < endTime) {
    const payload = buildDocumentPayload(workerId);
    const started = performance.now();
    try {
      const response = await fetch(`${TARGET_BASE_URL}/v1/documents`, {
        method: "POST",
        headers: buildHeaders(payload.storageKey),
        body: JSON.stringify(payload),
      });
      const durationMs = performance.now() - started;
      stats.total += 1;
      stats.durations.push(durationMs);
      if (response.ok) {
        stats.successes += 1;
      } else {
        stats.failures += 1;
        recordError(`${response.status} ${response.statusText}`);
        console.error(
          `[worker ${workerId}] Request failed (${response.status})`,
          await safeResponseText(response),
        );
      }
    } catch (error) {
      stats.total += 1;
      stats.failures += 1;
      recordError(error instanceof Error ? error.message : String(error));
      console.error(`[worker ${workerId}] Request crashed`, error);
      await wait(250);
    }
  }
}

function buildDocumentPayload(workerId) {
  const checksumSeed = randomUUID().replace(/-/g, "");
  return {
    patientId: `loadtest_patient_${workerId}`,
    title: "Load Test Document",
    documentType: "load-test",
    storageKey: `loadtest/${workerId}/${randomUUID()}.txt`,
    checksum: checksumSeed.slice(0, 32),
    contentType: "text/plain",
    sizeBytes: 1024,
    priority: "standard",
    uploadedBy: "loadtest-admin",
    metadata: {
      source: "loadtest",
      workerId,
    },
  };
}

function buildHeaders(storageKey) {
  const headers = {
    "content-type": "application/json",
    "x-request-id": randomUUID(),
    "x-loadtest-storage": storageKey,
  };
  if (AUTH_BEARER_TOKEN) {
    headers.authorization = `Bearer ${AUTH_BEARER_TOKEN}`;
  }
  return headers;
}

function recordError(key) {
  const prev = stats.errorSamples.get(key) ?? 0;
  stats.errorSamples.set(key, prev + 1);
}

async function safeResponseText(response) {
  try {
    return await response.text();
  } catch (error) {
    return `<!> unable to decode body (${error instanceof Error ? error.message : error})`;
  }
}

function percentile(values, fraction) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(
    sorted.length - 1,
    Math.floor(fraction * sorted.length),
  );
  return sorted[index];
}

function average(values) {
  if (values.length === 0) return 0;
  const total = values.reduce((acc, value) => acc + value, 0);
  return total / values.length;
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function main() {
  console.info(
    `Running Polaris load test – baseUrl=${TARGET_BASE_URL}, duration=${durationSeconds}s, concurrency=${concurrency}`,
  );
  const workers = Array.from({ length: concurrency }, (_, index) =>
    workerLoop(index + 1),
  );
  await Promise.all(workers);

  const successRate =
    stats.total === 0 ? 0 : ((stats.successes / stats.total) * 100).toFixed(2);
  const avg = average(stats.durations).toFixed(2);
  const p95 = percentile(stats.durations, 0.95).toFixed(2);

  console.info("---- Load Test Summary ----");
  console.info("Total requests:", stats.total);
  console.info("Successes:", stats.successes);
  console.info("Failures:", stats.failures);
  console.info("Success rate:", `${successRate}%`);
  console.info("Average latency (ms):", avg);
  console.info("p95 latency (ms):", p95);
  if (stats.errorSamples.size > 0) {
    console.info("Error samples:");
    for (const [key, count] of stats.errorSamples.entries()) {
      console.info(`  - ${key}: ${count}`);
    }
  }
}

main().catch((error) => {
  console.error("Load test crashed", error);
  process.exit(1);
});
