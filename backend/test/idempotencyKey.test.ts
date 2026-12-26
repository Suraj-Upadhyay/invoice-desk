import assert from "node:assert/strict";
import { test } from "node:test";
import { C_IdempotencyKeyMeta, withIdempotencyKey } from "../../shared/idempotencyKey.ts";

async function sent(message: object) {
  let body = "";
  await withIdempotencyKey(async (_url, init) => {
    body = String(init?.body);
    return new Response();
  })("http://localhost/", { method: "POST", body: JSON.stringify(message) });
  return JSON.parse(body);
}

test("each tool call gets a key of its own, and keeps the rest of its _meta", async () => {
  const call = {
    method: "tools/call",
    params: { name: "record_payment", _meta: { progressToken: 7 } },
  };
  const [first, second] = [await sent(call), await sent(call)];
  assert.match(first.params._meta[C_IdempotencyKeyMeta], /^[0-9a-f]{32}$/);
  assert.notEqual(
    first.params._meta[C_IdempotencyKeyMeta],
    second.params._meta[C_IdempotencyKeyMeta],
  );
  assert.equal(first.params._meta.progressToken, 7);
});

test("a key the SDK already sent is kept, and other messages are left as they are", async () => {
  const keyed = {
    method: "tools/call",
    params: { _meta: { [C_IdempotencyKeyMeta]: "from-the-sdk" } },
  };
  assert.deepEqual(await sent(keyed), keyed);
  assert.deepEqual(await sent({ method: "tools/list" }), { method: "tools/list" });
});
