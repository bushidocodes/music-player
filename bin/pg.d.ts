declare module 'pg' {
  export class Client {
    constructor(config: { connectionString?: string });
    connect(): Promise<void>;
    query(
      queryText: string,
      values?: readonly unknown[]
    ): Promise<{ rowCount: number | null }>;
    end(): Promise<void>;
  }
}
