declare module "sql.js" {
  export interface Statement {
    bind(values?: unknown[]): void;
    step(): boolean;
    get(): unknown[];
    getAsObject(): Record<string, unknown>;
    getColumnNames(): string[];
    free(): void;
  }

  export interface Database {
    prepare(query: string): Statement;
    exec(sql: string): void;
    close(): void;
    export(): Uint8Array;
  }

  export interface SqlJsStatic {
    Database: new (data?: Uint8Array) => Database;
  }

  export default function initSqlJs(config?: {
    locateFile?: (file: string) => string;
  }): Promise<SqlJsStatic>;
}
