// AppError: an error we throw ON PURPOSE, with an HTTP status code attached.
//
// Example (Phase 3):  throw new AppError('Job not found', 404);
// The central error handler sees `isOperational` and sends this message to the client.
// Any other error (a bug) gets a generic 500 so we never leak internal details.

export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}
