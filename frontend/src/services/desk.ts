import type { T_Desk } from "@shared/types";

const C_Unauthenticated = 401;

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(path, init);
  if (!response.ok && response.status !== C_Unauthenticated) {
    throw new Error(`The server answered ${response.status}`);
  }
  return response;
}

/** Gives null when nobody is signed in. */
export async function fetchDesk(): Promise<T_Desk | null> {
  const response = await request("/api/desk");
  return response.status === C_Unauthenticated ? null : response.json();
}

export async function signIn(accountId: string): Promise<void> {
  await request("/api/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ accountId }),
  });
}

export async function signOut(): Promise<void> {
  await request("/api/session", { method: "DELETE" });
}
