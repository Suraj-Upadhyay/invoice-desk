import { McpToolSource } from "@tensorpass/aiconnect";
import { withIdempotencyKey } from "@shared/idempotencyKey";

/**
 * The tools of one account, read from the server. After each call the page reads the desk again,
 * so the table and the meter show what the AI just did.
 */
export class DeskTools extends McpToolSource {
  private readonly onCalled: () => void;

  constructor(accountId: string, onCalled: () => void) {
    super(`/api/accounts/${accountId}/mcp`, "Invoice desk", {
      fetch: withIdempotencyKey((url, init) => fetch(url, init)),
    });
    this.onCalled = onCalled;
  }

  override async callTool(...call: Parameters<McpToolSource["callTool"]>) {
    try {
      return await super.callTool(...call);
    } finally {
      this.onCalled();
    }
  }
}
