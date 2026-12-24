/**
 * AppError.ts - An error we throw on purpose, with an HTTP status code
 * and a short machine-readable code, e.g. throw new AppError(404, 'NOT_FOUND', 'Member not found').
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}
