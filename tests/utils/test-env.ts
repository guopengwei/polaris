import { Buffer } from "node:buffer";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Env } from "@workers/shared/bindings";
import { hashPassword } from "better-auth/crypto";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { drizzle } from "drizzle-orm/d1";
import initSqlJs, {
  type Database as SqlJsDatabase,
  type Statement,
} from "sql.js";
import adminDefaults from "~/lib/auth/admin-defaults.json";
import * as schema from "~/lib/database/schema";

type SqlJsStatic = Awaited<ReturnType<typeof initSqlJs>>;

const projectRoot = process.cwd();
const migrationsDir = path.join(projectRoot, "drizzle");
const seedFile = path.join(projectRoot, "app", "lib", "database", "seed.sql");

const sqlJsPromise = initSqlJs({
  locateFile(file: string) {
    return path.join(projectRoot, "node_modules", "sql.js", "dist", file);
  },
});

type D1Result<T = Record<string, unknown>> = {
  results: T[];
  success: boolean;
  meta: { duration: number; changes: number };
};

function resolveRowsModified(db: SqlJsDatabase): number {
  const candidate = (db as unknown as { getRowsModified?: () => number })
    .getRowsModified;
  if (typeof candidate === "function") {
    return candidate.call(db);
  }
  return 0;
}

class SqlJsD1PreparedStatement {
  readonly sql: string;

  constructor(
    private readonly db: SqlJsDatabase,
    query: string,
    private readonly boundValues: unknown[] = [],
    private readonly maxBoundParameters?: number,
  ) {
    this.sql = query;
  }

  bind(...values: unknown[]): SqlJsD1PreparedStatement {
    if (
      this.maxBoundParameters !== undefined &&
      values.length > this.maxBoundParameters
    ) {
      throw new Error(
        `D1_ERROR: too many SQL variables: ${values.length} bound parameters exceeds ${this.maxBoundParameters}`,
      );
    }
    return new SqlJsD1PreparedStatement(
      this.db,
      this.sql,
      values,
      this.maxBoundParameters,
    );
  }

  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const rows = await this.#getRows();
    if (rows.length === 0) return null;
    if (column) {
      const firstRow = rows[0] as Record<string, unknown>;
      return (firstRow[column] ?? null) as T | null;
    }
    return rows[0] as T;
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    const rows = (await this.#getRows()) as T[];
    return { results: rows, success: true, meta: { duration: 0, changes: 0 } };
  }

  async raw<T = unknown[]>(options?: {
    columnNames?: boolean;
  }): Promise<T[] | [string[], ...T[]]> {
    return this.#withStatement((stmt) => {
      const columns = stmt.getColumnNames();
      const rows: unknown[][] = [];
      while (stmt.step()) {
        rows.push(stmt.get());
      }
      return options?.columnNames
        ? ([columns, ...rows] as [string[], ...T[]])
        : (rows as T[]);
    });
  }

  async run(): Promise<D1Result> {
    this.#withStatement((stmt) => {
      while (stmt.step()) {
        // exhaust to mimic D1 run semantics
      }
    });
    return {
      results: [],
      success: true,
      meta: { duration: 0, changes: resolveRowsModified(this.db) },
    };
  }

  async #getRows(): Promise<Record<string, unknown>[]> {
    return this.#withStatement((stmt) => {
      const rows: Record<string, unknown>[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      return rows;
    });
  }

  #withStatement<T>(callback: (statement: Statement) => T): T {
    const stmt = this.db.prepare(this.sql);
    try {
      if (this.boundValues.length > 0) {
        stmt.bind(this.boundValues);
      }
      return callback(stmt);
    } finally {
      stmt.free();
    }
  }
}

class SqlJsD1DatabaseSession {
  constructor(
    private readonly db: SqlJsDatabase,
    private readonly maxBoundParameters?: number,
  ) {}

  prepare(query: string) {
    return new SqlJsD1PreparedStatement(
      this.db,
      query,
      [],
      this.maxBoundParameters,
    );
  }

  batch(_statements: SqlJsD1PreparedStatement[]) {
    throw new Error("d1_batch_forbidden");
  }

  getBookmark(): string | null {
    return null;
  }
}

class SqlJsD1Database {
  constructor(
    private readonly db: SqlJsDatabase,
    private readonly maxBoundParameters?: number,
  ) {}

  prepare(query: string) {
    return new SqlJsD1PreparedStatement(
      this.db,
      query,
      [],
      this.maxBoundParameters,
    );
  }

  async batch(_statements: SqlJsD1PreparedStatement[]): Promise<D1Result[]> {
    throw new Error("d1_batch_forbidden");
  }

  async exec(query: string) {
    if (!query.trim())
      return { results: [], success: true, meta: { duration: 0, changes: 0 } };
    this.db.exec(query);
    return {
      results: [],
      success: true,
      meta: { duration: 0, changes: resolveRowsModified(this.db) },
    };
  }

  withSession() {
    return new SqlJsD1DatabaseSession(this.db, this.maxBoundParameters);
  }

  dump() {
    return Promise.resolve(this.db.export().buffer);
  }
}

function cleanSql(source: string) {
  return source
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .map((line) => line.replace(/-->.*$/, ""))
    .join("\n");
}

async function applyMigrations(db: SqlJsD1Database) {
  const all = (await readdir(migrationsDir)).filter((file) =>
    file.endsWith(".sql"),
  );
  // Ensure a deterministic order that respects dependencies:
  // - Run the base 0000_*.sql first
  // - Then apply ad-hoc schema-updates.sql (adds new tables referenced by later ALTERs)
  // - Finally, apply the remaining numbered migrations in ascending order
  const numbered = all
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort((a, b) => a.localeCompare(b));
  const others = all.filter((f) => !/^\d{4}_.+\.sql$/.test(f));
  const schemaUpdatesIndex = others.indexOf("schema-updates.sql");

  const ordered: string[] = [];
  if (numbered.length > 0) {
    // 0000 base
    const [base, ...rest] = numbered; // avoid non-null assertion by destructuring
    if (base === undefined) {
      throw new Error("Expected at least one numbered migration");
    }
    ordered.push(base);
    // schema-updates should come right after base to satisfy later ALTER statements
    if (schemaUpdatesIndex !== -1) {
      ordered.push("schema-updates.sql");
      others.splice(schemaUpdatesIndex, 1);
    }
    // rest of numbered
    ordered.push(...rest);
  } else {
    // Fallback: no numbered files, just apply others
    if (schemaUpdatesIndex !== -1) {
      ordered.push("schema-updates.sql");
      others.splice(schemaUpdatesIndex, 1);
    }
  }
  // Any remaining non-numbered files last
  ordered.push(...others.sort((a, b) => a.localeCompare(b)));

  await db.exec("PRAGMA foreign_keys = ON;");
  for (const file of ordered) {
    const contents = await readFile(path.join(migrationsDir, file), "utf8");
    const sql = cleanSql(contents).trim();
    if (sql.length === 0) continue;
    await db.exec(sql);
  }
}

async function applySeed(db: SqlJsD1Database) {
  const contents = await readFile(seedFile, "utf8");
  const sql = cleanSql(contents).trim();
  if (sql.length === 0) return;
  await db.exec(sql);
}

function createMemoryKV(): KVNamespace {
  const store = new Map<string, string>();
  return {
    async get(key: string, type?: "text" | "json" | "arrayBuffer") {
      const value = store.get(key);
      if (value == null) return null;
      if (type === "json") return JSON.parse(value);
      if (type === "arrayBuffer") return new TextEncoder().encode(value).buffer;
      return value;
    },
    async getWithMetadata(key: string) {
      const value = store.get(key);
      return { value: value ?? null, metadata: null } as const;
    },
    async put(
      key: string,
      value:
        | string
        | ArrayBuffer
        | Uint8Array
        | { arrayBuffer(): Promise<ArrayBuffer> },
    ) {
      if (typeof value === "string") {
        store.set(key, value);
        return;
      }
      if (value instanceof ArrayBuffer) {
        store.set(key, Buffer.from(value).toString("utf8"));
        return;
      }
      if (value instanceof Uint8Array) {
        store.set(key, Buffer.from(value).toString("utf8"));
        return;
      }
      const buffer = await value.arrayBuffer();
      store.set(key, Buffer.from(buffer).toString("utf8"));
    },
    async delete(key: string) {
      store.delete(key);
    },
    async list() {
      return {
        keys: Array.from(store.keys()).map((name) => ({
          name,
          expiration: null,
          metadata: null,
        })),
        list_complete: true,
      } as const;
    },
  } as unknown as KVNamespace;
}

async function normalizeR2Value(
  value: Parameters<R2Bucket["put"]>[1],
): Promise<Uint8Array> {
  if (typeof value === "string") {
    return new TextEncoder().encode(value);
  }
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value);
  }
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(
      value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength),
    );
  }
  if (
    value &&
    typeof (value as { arrayBuffer?: () => Promise<ArrayBuffer> })
      .arrayBuffer === "function"
  ) {
    const buffer = await (
      value as { arrayBuffer: () => Promise<ArrayBuffer> }
    ).arrayBuffer();
    return new Uint8Array(buffer);
  }
  throw new Error("Unsupported R2 value type in test environment");
}

function createMemoryR2(): R2Bucket {
  const store = new Map<string, Uint8Array>();

  function createObject(key: string, payload: Uint8Array): R2ObjectBody {
    const arrayBuffer = async () => payload.buffer.slice(0);
    return {
      key,
      size: payload.byteLength,
      etag: `"${key}"`,
      httpEtag: `"${key}"`,
      checksums: {} as R2Checksums,
      range: undefined,
      uploaded: new Date(),
      httpMetadata: undefined,
      customMetadata: undefined,
      body: null,
      text: async () => new TextDecoder().decode(payload),
      json: async () => JSON.parse(new TextDecoder().decode(payload)),
      arrayBuffer,
      readable: new ReadableStream({
        start(controller) {
          controller.enqueue(payload);
          controller.close();
        },
      }),
    } as unknown as R2ObjectBody;
  }

  return {
    async head(key: string) {
      const value = store.get(key);
      if (!value) return null;
      return createObject(key, value);
    },
    async get(key: string) {
      const value = store.get(key);
      if (!value) return null;
      return createObject(key, value);
    },
    async put(key: string, value: Parameters<R2Bucket["put"]>[1]) {
      const bytes = await normalizeR2Value(value);
      store.set(key, bytes);
      return createObject(key, bytes);
    },
    async delete(key: string) {
      store.delete(key);
    },
  } as unknown as R2Bucket;
}

function createMemoryQueue() {
  const messages: unknown[] = [];
  const metrics = () => ({
    backlogCount: messages.length,
    backlogBytes: 0,
  });
  return {
    async metrics() {
      return metrics();
    },
    async send(body: unknown) {
      messages.push(body);
      return { metadata: { metrics: metrics() } };
    },
    async sendBatch(batch: Iterable<MessageSendRequest<unknown>>) {
      for (const item of batch) {
        messages.push(item.body);
      }
      return { metadata: { metrics: metrics() } };
    },
    drain() {
      const drained = [...messages];
      messages.length = 0;
      return drained;
    },
  } as Queue & { drain(): unknown[] };
}

function createMetricsDataset() {
  const points: AnalyticsEngineDataPoint[] = [];
  return {
    writeDataPoint(point: AnalyticsEngineDataPoint) {
      points.push(point);
    },
    drain() {
      const snapshot = [...points];
      points.length = 0;
      return snapshot;
    },
  } as AnalyticsEngineDataset & { drain(): AnalyticsEngineDataPoint[] };
}

function createServiceStub(): Fetcher {
  return {
    fetch: async () =>
      new Response("service stub not implemented", { status: 501 }),
    connect() {
      throw new Error("service stub connect not implemented");
    },
  } as unknown as Fetcher;
}

const ADMIN_ACCOUNT_ROW_ID = "admin_account_credential";

async function ensureDefaultAdmin(
  db: DrizzleD1Database<typeof schema>,
): Promise<void> {
  const now = new Date();
  const passwordHash = await hashPassword(adminDefaults.password);

  await db
    .insert(schema.user)
    .values({
      id: adminDefaults.id,
      name: adminDefaults.name,
      email: adminDefaults.email,
      emailVerified: true,
      image: null,
      role: "admin",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: schema.user.id,
      set: {
        name: adminDefaults.name,
        email: adminDefaults.email,
        emailVerified: true,
        role: "admin",
        banned: false,
        banReason: null,
        banExpires: null,
        updatedAt: now,
      },
    });

  await db
    .insert(schema.account)
    .values({
      id: ADMIN_ACCOUNT_ROW_ID,
      issuer: "local:credential",
      accountId: adminDefaults.id,
      providerId: "credential",
      userId: adminDefaults.id,
      accessToken: null,
      refreshToken: null,
      idToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
      scope: null,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: schema.account.id,
      set: {
        issuer: "local:credential",
        accountId: adminDefaults.id,
        userId: adminDefaults.id,
        password: passwordHash,
        updatedAt: now,
      },
    });
}

type TestContextOptions = {
  seed?: boolean;
  maxBoundParameters?: number;
};

export async function createTestContext(options: TestContextOptions = {}) {
  const { seed = true, maxBoundParameters } = options;
  const SQL: SqlJsStatic = await sqlJsPromise;
  const sqlite = new SQL.Database();
  const d1 = new SqlJsD1Database(sqlite, maxBoundParameters);
  await applyMigrations(d1);
  if (seed) {
    await applySeed(d1);
  }

  const documentQueue = createMemoryQueue();
  const aiQueue = createMemoryQueue();
  const notificationQueue = createMemoryQueue();
  const paymentQueue = createMemoryQueue();
  const campaignExportQueue = createMemoryQueue();
  const reportPdfQueue = createMemoryQueue();
  const deepSearchQueue = createMemoryQueue();
  const proReportsQueue = createMemoryQueue();
  const trialMatchingQueue = createMemoryQueue();
  const molecularTumorBoardQueue = createMemoryQueue();
  const caseRefreshQueue = createMemoryQueue();
  const guidelineQueue = createMemoryQueue();
  const secondOpinionQueue = createMemoryQueue();
  const metricsDataset = createMetricsDataset();

  const env = {
    APP_KV: createMemoryKV(),
    R2: createMemoryR2(),
    DB: d1 as unknown as D1Database,
    ENVIRONMENT: "development",
    BETTER_AUTH_URL: "http://localhost:5173",
    ALLOWED_ORIGINS: "http://localhost:5173",
    API_AUTH_TOKEN: "test-token",
    SESSION_MAX_AGE_SECONDS: "1209600",
    SESSION_UPDATE_AGE_SECONDS: "43200",
    SESSION_FRESH_AGE_SECONDS: "300",
    SESSION_COOKIE_CACHE_MAX_AGE_SECONDS: "300",
    BETTER_AUTH_SECRET: "",
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    GEMINI_API_KEY: "",
    PHI_AI_PROCESSING_APPROVED: "true",
    PATIENT_ASSISTANT_AI_RELEASE_APPROVED: "true",
    CAREGIVER_MANAGE_CAPABILITIES_V1: "true",
    PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS: "true",
    RESEARCH_EXPORT_RELEASE_APPROVED: "true",
    MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED: "true",
    LLM_CACHE_ENCRYPTION_KEYS: "1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    LLM_CACHE_ACTIVE_KEY_VERSION: "1",
    LLM_CACHE_DEFAULT_TTL_SECONDS: "86400",
    DOC_SERVICE: createServiceStub(),
    AI_SERVICE: createServiceStub(),
    NOTIFICATION_QUEUE: notificationQueue,
    PAYMENT_QUEUE: paymentQueue,
    CAMPAIGN_EXPORT_QUEUE: campaignExportQueue,
    PDF_QUEUE: reportPdfQueue,
    DEEP_SEARCH_QUEUE: deepSearchQueue,
    METRICS: metricsDataset,
  } as unknown as Env;

  (env as Env & { DOCUMENT_QUEUE: Queue }).DOCUMENT_QUEUE = documentQueue;
  (env as Env & { AI_QUEUE: Queue }).AI_QUEUE = aiQueue;
  (env as Env & { TRIAL_MATCHING_QUEUE: Queue }).TRIAL_MATCHING_QUEUE =
    trialMatchingQueue;
  (env as Env & { PRO_REPORTS_QUEUE: Queue }).PRO_REPORTS_QUEUE =
    proReportsQueue;
  (
    env as Env & {
      MOLECULAR_TUMOR_BOARD_QUEUE: Queue;
    }
  ).MOLECULAR_TUMOR_BOARD_QUEUE = molecularTumorBoardQueue;
  (env as Env & { CASE_REFRESH_QUEUE: Queue }).CASE_REFRESH_QUEUE =
    caseRefreshQueue;
  (env as Env & { GUIDELINE_QUEUE: Queue }).GUIDELINE_QUEUE = guidelineQueue;
  (env as Env & { SECOND_OPINION_QUEUE: Queue }).SECOND_OPINION_QUEUE =
    secondOpinionQueue;

  const secretEnv = env as Env & {
    BETTER_AUTH_SECRET: string;
    GOOGLE_CLIENT_ID: string;
    GOOGLE_CLIENT_SECRET: string;
    GEMINI_API_KEY: string;
    PHI_AI_PROCESSING_APPROVED: string;
    PATIENT_ASSISTANT_AI_RELEASE_APPROVED: string;
    RESEARCH_EXPORT_RELEASE_APPROVED: string;
    MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED: string;
    LLM_CACHE_ENCRYPTION_KEYS: string;
    LLM_CACHE_ACTIVE_KEY_VERSION: string;
    LLM_CACHE_DEFAULT_TTL_SECONDS: string;
  };

  secretEnv.BETTER_AUTH_SECRET = "integration-test-secret-32chars!!";
  secretEnv.GOOGLE_CLIENT_ID = "google-client-id";
  secretEnv.GOOGLE_CLIENT_SECRET = "google-client-secret";
  secretEnv.GEMINI_API_KEY = "test-gemini-api-key";
  secretEnv.LLM_CACHE_ENCRYPTION_KEYS =
    "v1:MTIzNDU2Nzg5MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTI=";
  secretEnv.LLM_CACHE_ACTIVE_KEY_VERSION = "1";
  secretEnv.LLM_CACHE_DEFAULT_TTL_SECONDS = "86400";

  const db = drizzle(env.DB, { schema });

  await ensureDefaultAdmin(db);

  return {
    env: secretEnv,
    sqlite,
    db,
    queues: {
      document: documentQueue,
      ai: aiQueue,
      notification: notificationQueue,
      payment: paymentQueue,
      campaignExport: campaignExportQueue,
      pdf: reportPdfQueue,
      deepSearch: deepSearchQueue,
      proReports: proReportsQueue,
      trialMatching: trialMatchingQueue,
      molecularTumorBoard: molecularTumorBoardQueue,
      caseRefresh: caseRefreshQueue,
      guideline: guidelineQueue,
      secondOpinion: secondOpinionQueue,
    },
    metrics: metricsDataset,
    dispose() {
      sqlite.close();
    },
  } as {
    env: Env & {
      BETTER_AUTH_SECRET: string;
      GOOGLE_CLIENT_ID: string;
      GOOGLE_CLIENT_SECRET: string;
      GEMINI_API_KEY: string;
      PHI_AI_PROCESSING_APPROVED: string;
      PATIENT_ASSISTANT_AI_RELEASE_APPROVED: string;
      RESEARCH_EXPORT_RELEASE_APPROVED: string;
      MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED: string;
      LLM_CACHE_ENCRYPTION_KEYS: string;
      LLM_CACHE_ACTIVE_KEY_VERSION: string;
      LLM_CACHE_DEFAULT_TTL_SECONDS: string;
    };
    sqlite: SqlJsDatabase;
    db: DrizzleD1Database<typeof schema>;
    queues: {
      document: Queue & { drain(): unknown[] };
      ai: Queue & { drain(): unknown[] };
      notification: Queue & { drain(): unknown[] };
      payment: Queue & { drain(): unknown[] };
      campaignExport: Queue & { drain(): unknown[] };
      pdf: Queue & { drain(): unknown[] };
      deepSearch: Queue & { drain(): unknown[] };
      proReports: Queue & { drain(): unknown[] };
      trialMatching: Queue & { drain(): unknown[] };
      molecularTumorBoard: Queue & { drain(): unknown[] };
      caseRefresh: Queue & { drain(): unknown[] };
      guideline: Queue & { drain(): unknown[] };
      secondOpinion: Queue & { drain(): unknown[] };
    };
    metrics: AnalyticsEngineDataset & {
      drain(): AnalyticsEngineDataPoint[];
    };
    dispose: () => void;
  };
}
