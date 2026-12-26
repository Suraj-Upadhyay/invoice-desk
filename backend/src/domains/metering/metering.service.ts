import type { T_Usage } from "../../../../shared/types.ts";
import type { Database, Transaction } from "../../database/index.ts";
import { ToolRefusal } from "../../utility/error.util.ts";
import { hashArguments } from "../../utility/hash.util.ts";
import { MeteringRepository } from "./metering.repository.ts";
import type { T_ToolAnswer, T_ToolCall, T_ToolRun } from "./metering.types.ts";

export class MeteringService {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  /**
   * Runs a tool call once and counts it once, however many copies of it arrive.
   *
   * Everything happens in one transaction. If the server stops or the database fails part way, the
   * tool's writes, the count and the claim on the key are undone together, and the key is free for
   * the next try.
   */
  async runOnce(call: T_ToolCall, run: T_ToolRun): Promise<T_ToolAnswer> {
    const argumentsHash = hashArguments(call.args);

    return this.answerRefusal(() =>
      this.database.transaction(async (tx) => {
        const meteringRepository = new MeteringRepository(tx);

        const callId = await meteringRepository.claimCall(call, argumentsHash);
        if (callId === null) {
          return this.repeatFirstAnswer(meteringRepository, call, argumentsHash);
        }

        const isWithinLimit = await meteringRepository.countCall(call.accountId);
        if (!isWithinLimit) {
          throw new ToolRefusal(
            "This account has used all its AI actions for the month. Nothing was done.",
          );
        }

        const answer = await this.runTool(tx, callId, run);
        await meteringRepository.saveAnswer(callId, answer);
        return answer;
      }),
    );
  }

  async readUsage(accountId: string): Promise<T_Usage> {
    return new MeteringRepository(this.database).readUsage(accountId);
  }

  /** A later copy of a call that already ran gets the answer the first one got. */
  private async repeatFirstAnswer(
    meteringRepository: MeteringRepository,
    call: T_ToolCall,
    argumentsHash: string,
  ): Promise<T_ToolAnswer> {
    const first = await meteringRepository.findCall(call.accountId, call.idempotencyKey);
    if (first.tool !== call.tool || first.argumentsHash !== argumentsHash) {
      throw new ToolRefusal(
        "This idempotency key was already used for a different call. Nothing was done.",
      );
    }
    return first.answer;
  }

  /**
   * A tool that refuses still ran, so its refusal is kept and counted. The savepoint undoes only
   * what the tool wrote before it refused.
   */
  private async runTool(tx: Transaction, callId: number, run: T_ToolRun): Promise<T_ToolAnswer> {
    return this.answerRefusal(() =>
      tx.savepoint(async () => ({
        text: JSON.stringify(await run(tx, callId)),
        isError: false,
      })),
    );
  }

  /** Gives a refusal as an answer the AI can read. Any other error keeps going up. */
  private async answerRefusal(run: () => Promise<T_ToolAnswer>): Promise<T_ToolAnswer> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof ToolRefusal) {
        return { text: error.message, isError: true };
      }
      throw error;
    }
  }
}
