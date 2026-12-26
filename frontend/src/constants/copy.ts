import type { T_PaymentMethod } from "@shared/types";

export const C_DeskUnreadable = "The desk could not be read. Reload the page to try again.";
export const C_SignInFailed = "That account did not open. Try again.";

export const C_PaymentMethodNames: Record<T_PaymentMethod, string> = {
  bank_transfer: "Bank transfer",
  upi: "UPI",
  cash: "Cash",
  card: "Card",
};
