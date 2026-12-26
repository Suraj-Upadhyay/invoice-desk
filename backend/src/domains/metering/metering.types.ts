import type { Transaction } from "../../database/index.ts";

export interface T_ToolCall {
  accountId: string;
  idempotencyKey: string;
  tool: string;
  args: Record<string, unknown>;
}

export interface T_ToolAnswer {
  text: string;
  isError: boolean;
}

/** What an earlier copy of a call left behind. */
export interface T_RecordedCall {
  tool: string;
  argumentsHash: string;
  answer: T_ToolAnswer;
}

/** The tool's own work, done in the transaction that also counts the call. */
export type T_ToolRun = (tx: Transaction, callId: number) => Promise<unknown>;
