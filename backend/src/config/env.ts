/** The server's settings, read once from the environment. */
export const C_Env = {
  port: Number(process.env.PORT ?? 8080),
  host: process.env.HOST ?? "127.0.0.1",
  databaseUrl:
    process.env.DATABASE_URL ?? "postgres://invoice:invoice@127.0.0.1:55432/invoice_desk",
  /** Set to true behind an HTTPS proxy, so the browser sends the session over HTTPS only. */
  secureCookie: process.env.SECURE_COOKIE === "true",
  /** Set to true only behind a proxy that overwrites X-Forwarded-For, which the rate limit reads. */
  trustProxy: process.env.TRUST_PROXY === "true",
};
