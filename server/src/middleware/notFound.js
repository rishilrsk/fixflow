// notFound: runs only when no route matched. Turns it into a 404 error
// and passes it to the error handler, so every error has the same JSON shape.

import { AppError } from '../utils/AppError.js';

export function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}
