import type { T_Usage } from "../../../../shared/types.ts";
import type { T_Queryable } from "../../database/index.ts";
import type { T_RecordedCall, T_ToolAnswer, T_ToolCall } from "./metering.types.ts";

const C_CurrentMonth = "date_trunc('month', now() AT TIME ZONE 'utc')::date";

export class MeteringRepository {
  private readonly db: T_Queryable;

  constructor(db: T_Queryable) {
    this.db = db;
  }

  /**
   * Gives the new call's id, or null when another copy already holds the key. While that copy is
   * still running, Postgres makes this insert wait for it to finish.
   */
  async claimCall(call: T_ToolCall, argumentsHash: string): Promise<number | null> {
    const { rows } = await this.db.query<{ id: number }>(
      `INSERT INTO tool_calls (account_id, idempotency_key, tool, arguments_hash)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (account_id, idempotency_key) DO NOTHING
       RETURNING id`,
      [call.accountId, call.idempotencyKey, call.tool, argumentsHash],
    );
    return rows[0]?.id ?? null;
  }

  async findCall(accountId: string, idempotencyKey: string): Promise<T_RecordedCall> {
    const { rows } = await this.db.query<T_RecordedCall>(
      `SELECT tool, arguments_hash AS "argumentsHash", result AS answer
         FROM tool_calls
        WHERE account_id = $1 AND idempotency_key = $2`,
      [accountId, idempotencyKey],
    );
    return rows[0]!;
  }

  /**
   * Adds one to the month, or gives false when the limit is reached. The check and the count are
   * one statement, so two calls can never both take the last place.
   */
  async countCall(accountId: string): Promise<boolean> {
    const { rowCount } = await this.db.query(
      `INSERT INTO monthly_usage AS usage (account_id, month, calls)
       SELECT id, ${C_CurrentMonth}, 1
         FROM accounts
        WHERE id = $1 AND monthly_call_limit > 0
       ON CONFLICT (account_id, month) DO UPDATE SET calls = usage.calls + 1
        WHERE usage.calls < (SELECT monthly_call_limit FROM accounts WHERE id = $1)`,
      [accountId],
    );
    return rowCount === 1;
  }

  async saveAnswer(callId: number, answer: T_ToolAnswer): Promise<void> {
    await this.db.query("UPDATE tool_calls SET result = $2 WHERE id = $1", [callId, answer]);
  }

  async readUsage(accountId: string): Promise<T_Usage> {
    const { rows } = await this.db.query<T_Usage>(
      `SELECT coalesce(usage.calls, 0) AS used, accounts.monthly_call_limit AS limit
         FROM accounts
         LEFT JOIN monthly_usage AS usage
           ON usage.account_id = accounts.id AND usage.month = ${C_CurrentMonth}
        WHERE accounts.id = $1`,
      [accountId],
    );
    return rows[0]!;
  }
}
