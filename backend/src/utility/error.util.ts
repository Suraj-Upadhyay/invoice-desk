/** Every failure the API can answer with: its HTTP status and the message the caller reads. */
export const C_Errors = {
  // Request
  INVALID_REQUEST: { status: 400, message: "The request is not valid." },
  FOREIGN_ORIGIN: { status: 403, message: "This request did not come from the invoice desk." },
  METHOD_NOT_ALLOWED: { status: 405, message: "Method not allowed." },

  // Auth
  UNAUTHENTICATED: { status: 401, message: "Sign in first." },
  ACCOUNT_NOT_FOUND: { status: 404, message: "There is no such account." },
  WRONG_ACCOUNT: { status: 403, message: "This page belongs to another account. Reload it." },

  // Anything else
  INTERNAL: { status: 500, message: "Something went wrong." },
} as const;

export type T_ErrorCode = keyof typeof C_Errors;

/** A failure the caller is told about. The error handler turns it into the answer. */
export class ApiError extends Error {
  readonly code: T_ErrorCode;
  readonly status: number;

  constructor(code: T_ErrorCode) {
    super(C_Errors[code].message);
    this.code = code;
    this.status = C_Errors[code].status;
  }
}

/** A tool understood the call and turned it down. The visitor's AI reads the message. */
export class ToolRefusal extends Error {}
