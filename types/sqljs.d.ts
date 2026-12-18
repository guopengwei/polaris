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
    run(sql: string, values?: unknown[]): Database;
    prepare(query: string): Statement;
    exec(sql: string): { columns: string[]; values: unknown[][] }[];
    create_function(name: string, callback: () => number): Database;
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
