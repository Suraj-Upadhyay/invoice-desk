import type { T_Account } from "../../../../shared/types.ts";
import type { T_Queryable } from "../../database/index.ts";

export class AuthRepository {
  private readonly db: T_Queryable;

  constructor(db: T_Queryable) {
    this.db = db;
  }

  /** Gives false when there is no such account. */
  async createSession(tokenHash: Buffer, accountId: string, seconds: number): Promise<boolean> {
    const { rowCount } = await this.db.query(
      `INSERT INTO sessions (token_hash, account_id, expires_at)
       SELECT $1, id, now() + make_interval(secs => $3) FROM accounts WHERE id = $2`,
      [tokenHash, accountId, seconds],
    );
    return rowCount === 1;
  }

  async findAccountBySession(tokenHash: Buffer): Promise<T_Account | null> {
    const { rows } = await this.db.query<T_Account>(
      `SELECT accounts.id, accounts.name
         FROM sessions
         JOIN accounts ON accounts.id = sessions.account_id
        WHERE sessions.token_hash = $1 AND sessions.expires_at > now()`,
      [tokenHash],
    );
    return rows[0] ?? null;
  }

  async deleteSession(tokenHash: Buffer): Promise<void> {
    await this.db.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
  }
}
