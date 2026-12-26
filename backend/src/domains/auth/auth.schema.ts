import { z } from "zod";

const C_MaxAccountIdLength = 40;

export const signInSchema = z.strictObject({
  accountId: z.string().max(C_MaxAccountIdLength),
});
