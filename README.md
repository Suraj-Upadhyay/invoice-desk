# Invoice desk

A small invoice app with an [AI Connect](https://github.com/tensorpass/aiconnect) chat. Ask "which invoices are overdue?" or "record ₹12,000 by UPI against invoice 14", and your own AI account does the work.

It is built around two promises:

- **A payment is recorded once**, however many times the request arrives.
- **Every AI action is counted once** against the account's monthly limit.

## Run it

You need Docker.

```bash
docker compose up --build
```

Open http://127.0.0.1:8080 and pick a sample account. To chat, connect an AI account with [AI Wallet](https://tensorpass.app/wallet) or sign in with OpenRouter in the chat.

To see the first promise without an AI account, send one payment three times at once:

```bash
npm install
npm run send-three-copies
```

```text
Before: { leftToPay: 31800, aiActions: 0 }
Copy 1: {"recorded":{"invoiceNumber":15,"amountRupees":100, ...
Copy 2: {"recorded":{"invoiceNumber":15,"amountRupees":100, ...
Copy 3: {"recorded":{"invoiceNumber":15,"amountRupees":100, ...
After:  { leftToPay: 31700, aiActions: 1 }
```

All three copies hear that the payment went through, and ₹100 moved once.

## How a payment happens once

When a connection drops, the browser can send the same request again without telling the page. AI Connect's README describes one approved order that reached a test shop three times within 12 milliseconds.

Each tool call carries an idempotency key, and every copy of the call carries the same one. The server handles a call in one database transaction ([`backend/src/domains/metering/metering.service.ts`](backend/src/domains/metering/metering.service.ts)):

1. **Claim the key.** It is unique per account. A copy that arrives while the first is running waits for it to finish.
2. **Count the call** against the month's limit. One SQL statement checks and counts, so two calls can never both take the last place.
3. **Run the tool.** For a payment, the invoice row is locked, so two different payments cannot both spend the same balance.
4. **Keep the answer.** Later copies get the same answer as the first.

If anything fails part way, all four steps are undone together, and the key is free for the next try. The row that stops a repeat is also the row that is counted, so the payments and the usage cannot disagree.

## Other decisions

- **The visitor approves every payment.** Reading runs on its own. The approval card shows the customer from the page's data, not from the model.
- **The account comes from the session**, never from the model, so nothing written in the chat can reach another account.
- **An old tab cannot pay into the wrong account.** The tool address names the account the page was opened for, and the server refuses it if someone else has signed in since.
- **Amounts are whole paise in the database**, so sums never round.
- **A refused payment still counts as an action**, since the tool ran. A call over the limit does not.
- **The page adds the key itself for now.** AI Connect sends one since 24 December 2026, but the newest npm version, 0.1.27, does not yet. [`shared/idempotencyKey.ts`](shared/idempotencyKey.ts) leaves a key the SDK already sent alone.

## What it leaves out

- **Real sign in.** The sample accounts open with one click and no password.
- **A shared rate limit.** The limit per address is kept in memory, which fits one server process. The monthly limit is in Postgres and holds across many.
- **Cleaning up.** Old tool calls and expired sessions are never deleted.
- **Taking money.** Recording a payment moves nothing. A version that charges a card would pass the same key to the payment provider.

## Tests

```bash
docker compose up -d db
npm test
```

They run against a real Postgres: ten copies at once, payments racing for one balance, calls racing for the last places in the month, a failure after the payment was written, and one account reaching for another's invoices.

## Work on it

```bash
docker compose up -d db
npm install
npm run dev:backend    # the API on port 8080
npm run dev:frontend   # the page on port 5173, in a second terminal
```

`npm run lint`, `npm run format:check`, `npm run build` and `npm test` all run in CI.

The backend is TypeScript on Node.js 24 with Fastify and Postgres. The frontend is React with Vite and Tailwind.

```text
backend/src/
  domains/
    metering/    runs each tool call once and counts it once
    invoice/     invoices and the payments against them
    mcp/         the tools the AI can call
    auth/        sessions
    desk/        what the page shows
    health/      the health check
  routes/        builds the services and registers every route
  middleware/    sign in, request origin and error answers
  database/      connection, transactions, migrations and sample data
  config/  types/  utility/
frontend/src/
  page/  components/  hooks/  services/  constants/  utility/
shared/        types and the idempotency key, used by both sides
```

In a backend domain, the controller handles HTTP, the service holds the rules and the repository holds the SQL.

## AI use

Built with Claude Code (Claude Opus 5.6).
