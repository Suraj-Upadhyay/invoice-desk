import pg from "pg";

/**
 * Amounts and ids are bigint in Postgres, which the driver returns as text. Every amount here stays
 * far below Number.MAX_SAFE_INTEGER, and a value above it fails loudly instead of losing digits.
 */
pg.types.setTypeParser(pg.types.builtins.INT8, (text) => {
  const value = Number(text);
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${text} is too large to read as a number`);
  }
  return value;
});
/** A date has no time zone, so it stays the text Postgres wrote. */
pg.types.setTypeParser(pg.types.builtins.DATE, (text) => text);

const C_MaxConnections = 10;
const C_StatementTimeoutMs = 15_000;

/** What a repository needs. It is given the database or a transaction, and works the same in both. */
export interface T_Queryable {
  query<Row extends pg.QueryResultRow>(
    sql: string,
    values?: unknown[],
  ): Promise<pg.QueryResult<Row>>;
}

/** One open transaction, on one connection. */
export class Transaction implements T_Queryable {
  private readonly client: pg.PoolClient;

  constructor(client: pg.PoolClient) {
    this.client = client;
  }

  query<Row extends pg.QueryResultRow>(sql: string, values?: unknown[]) {
    return this.client.query<Row>(sql, values);
  }

  /** Runs one step of the transaction. If it fails, only its own writes are undone. */
  async savepoint<Result>(run: () => Promise<Result>): Promise<Result> {
    await this.client.query("SAVEPOINT step");
    try {
      const result = await run();
      await this.client.query("RELEASE SAVEPOINT step");
      return result;
    } catch (error) {
      await this.client.query("ROLLBACK TO SAVEPOINT step");
      throw error;
    }
  }
}

export class Database implements T_Queryable {
  readonly pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({
      connectionString,
      max: C_MaxConnections,
      statement_timeout: C_StatementTimeoutMs,
    });
  }

  query<Row extends pg.QueryResultRow>(sql: string, values?: unknown[]) {
    return this.pool.query<Row>(sql, values);
  }

  /** Commits what `run` wrote when it returns, and undoes all of it when it throws. */
  async transaction<Result>(run: (tx: Transaction) => Promise<Result>): Promise<Result> {
    const client = await this.pool.connect();
    let rollbackError: Error | undefined;
    try {
      await client.query("BEGIN");
      const result = await run(new Transaction(client));
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch((failure: Error) => {
        rollbackError = failure;
      });
      throw error;
    } finally {
      // A connection that could not roll back is closed, not handed to the next request.
      client.release(rollbackError);
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
