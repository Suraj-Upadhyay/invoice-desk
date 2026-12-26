import { randomBytes } from "node:crypto";
import type { T_Account } from "../../../../shared/types.ts";
import { ApiError } from "../../utility/error.util.ts";
import { hashToken } from "../../utility/hash.util.ts";
import { C_SessionSeconds } from "./auth.constants.ts";
import type { AuthRepository } from "./auth.repository.ts";

const C_TokenBytes = 32;

export class AuthService {
  private readonly authRepository: AuthRepository;

  constructor(authRepository: AuthRepository) {
    this.authRepository = authRepository;
  }

  /** A stand in for a real sign in: it opens a sample account by its id, with no password. */
  async signIn(accountId: string): Promise<string> {
    const token = randomBytes(C_TokenBytes).toString("base64url");
    const created = await this.authRepository.createSession(
      hashToken(token),
      accountId,
      C_SessionSeconds,
    );
    if (!created) {
      throw new ApiError("ACCOUNT_NOT_FOUND");
    }
    return token;
  }

  async authenticate(token: string | undefined): Promise<T_Account> {
    const account = token ? await this.authRepository.findAccountBySession(hashToken(token)) : null;
    if (!account) {
      throw new ApiError("UNAUTHENTICATED");
    }
    return account;
  }

  async signOut(token: string | undefined): Promise<void> {
    if (token) {
      await this.authRepository.deleteSession(hashToken(token));
    }
  }
}
