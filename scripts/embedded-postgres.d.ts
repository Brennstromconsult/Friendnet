// Minimal local types: embedded-postgres is ESM-only and its "exports"-only
// package.json is invisible to CommonJS moduleResolution. Dev-only dependency.
declare module "embedded-postgres" {
  interface EmbeddedPostgresOptions {
    databaseDir?: string;
    user?: string;
    password?: string;
    port?: number;
    persistent?: boolean;
    onLog?: (message: string) => void;
    onError?: (message: string) => void;
  }
  export default class EmbeddedPostgres {
    constructor(options?: EmbeddedPostgresOptions);
    initialise(): Promise<void>;
    start(): Promise<void>;
    stop(): Promise<void>;
    createDatabase(name: string): Promise<void>;
    dropDatabase(name: string): Promise<void>;
  }
}
