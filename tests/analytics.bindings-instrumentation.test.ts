import { getBindingRegistry } from "@workers/shared/bindings";
import { describe, expect, it } from "vitest";

function createMetricCapture() {
  const points: AnalyticsEngineDataPoint[] = [];
  const dataset: AnalyticsEngineDataset = {
    writeDataPoint(point?: AnalyticsEngineDataPoint) {
      if (point) {
        points.push(point);
      }
    },
  };

  return { dataset, points };
}

function createMemoryKv(): KVNamespace {
  return {
    async get() {
      return null;
    },
    async getWithMetadata() {
      return { value: null, metadata: null };
    },
    async put() {},
    async delete() {},
    async list() {
      return { keys: [], list_complete: true, cursor: "" };
    },
  } as unknown as KVNamespace;
}

function blobToString(value: string | ArrayBuffer | null | undefined): string {
  if (typeof value === "string") {
    return value;
  }
  if (value instanceof ArrayBuffer) {
    return new TextDecoder().decode(value);
  }
  return "";
}

class FakePreparedStatement {
  constructor(private readonly sql: string) {
    this.sql = sql;
  }

  bind(..._args: unknown[]) {
    return this;
  }

  async first() {
    return null;
  }

  async all() {
    return {
      results: [{ sql: this.sql }],
      success: true,
      meta: { duration: 0, changes: 0 },
    };
  }

  async raw() {
    return [];
  }

  async run() {
    return {
      results: [],
      success: true,
      meta: { duration: 0, changes: 0 },
    };
  }
}

class FakeD1Session {
  prepare(query: string) {
    return new FakePreparedStatement(query);
  }

  async batch(statements: unknown[]) {
    return statements.map(() => ({
      results: [],
      success: true,
      meta: { duration: 0, changes: 0 },
    }));
  }

  getBookmark() {
    return null;
  }
}

class FakeD1Database {
  prepare(query: string) {
    return new FakePreparedStatement(query);
  }

  async batch(statements: unknown[]) {
    return statements.map(() => ({
      results: [],
      success: true,
      meta: { duration: 0, changes: 0 },
    }));
  }

  async exec(_query: string) {
    return {
      results: [],
      success: true,
      meta: { duration: 0, changes: 0 },
    };
  }

  withSession() {
    return new FakeD1Session();
  }

  async dump() {
    return new ArrayBuffer(0);
  }
}

class FakeR2Bucket {
  async get(_key: string) {
    return null;
  }

  async put(_key: string, _value: unknown) {
    return { key: "key" } as unknown as R2Object;
  }

  async delete(_key: string) {}

  async head(_key: string) {
    return null;
  }

  async list() {
    return {
      objects: [],
      delimitedPrefixes: [],
      truncated: false,
    } as unknown as R2Objects;
  }
}

describe("analytics bindings instrumentation", () => {
  it("emits db.query and r2.operation metrics via wrapped bindings", async () => {
    const { dataset, points } = createMetricCapture();
    const env = {
      APP_KV: createMemoryKv(),
      DB: new FakeD1Database() as unknown as D1Database,
      R2: new FakeR2Bucket() as unknown as R2Bucket,
      METRICS: dataset,
    } as unknown as Env;

    const bindings = getBindingRegistry(env);

    await bindings.db.prepare("SELECT 1").all();
    await bindings.db.exec("SELECT 1");
    await bindings.db.batch([
      bindings.db.prepare("SELECT 1"),
      bindings.db.prepare("SELECT 2"),
    ]);
    await bindings.r2.get("doc/key");
    await bindings.r2.put("doc/key", "payload");
    await bindings.r2.delete("doc/key");

    const dbPoints = points.filter(
      (point) => point.indexes?.[0] === "unknown:db.query",
    );
    const r2Points = points.filter(
      (point) => point.indexes?.[0] === "unknown:r2.operation",
    );

    expect(dbPoints.length).toBeGreaterThanOrEqual(3);
    expect(
      dbPoints.some((point) => blobToString(point.blobs?.[6]) === "all"),
    ).toBe(true);
    expect(
      dbPoints.some((point) => blobToString(point.blobs?.[6]) === "exec"),
    ).toBe(true);

    const batchPoint = dbPoints.find(
      (point) => blobToString(point.blobs?.[6]) === "batch",
    );
    expect(batchPoint?.doubles?.[0]).toBe(2);

    expect(r2Points.length).toBeGreaterThanOrEqual(3);
    expect(
      r2Points.some((point) => blobToString(point.blobs?.[6]) === "get"),
    ).toBe(true);
    expect(
      r2Points.some((point) => blobToString(point.blobs?.[6]) === "put"),
    ).toBe(true);
    expect(
      r2Points.some((point) => blobToString(point.blobs?.[6]) === "delete"),
    ).toBe(true);
  });
});
