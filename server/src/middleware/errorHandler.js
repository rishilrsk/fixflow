// errorHandler: the ONE place where every error becomes an HTTP response.
//
// Express recognises an error handler because it has FOUR parameters (err, req, res, next).
// In Express 5, an error thrown inside an async route handler arrives here automatically.

import { config } from '../config/env.js';

export function errorHandler(err, req, res, next) {
  // Mistakes the client made that Express/libraries detect for us:
  // malformed JSON body, or a body larger than our limit.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }

  // MongoDB refused a duplicate value for a unique index (e.g. same email twice).
  if (err.code === 11000) {
    return res.status(409).json({ message: 'A record with this value already exists' });
  }

  // Mongoose schema validation failed (a required field missing, a value too long...).
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Please fix the highlighted fields',
      errors: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    });
  }

  // A value couldn't be converted to the schema type, e.g. "abc" used as an ObjectId.
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }

  // Errors we threw on purpose (AppError) carry a safe message and a status code.
  if (err.isOperational) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Anything else is a bug. Log the full details on the server...
  console.error('💥 Unexpected error:', err);

  // ...but tell the client only what is safe. Stack traces reveal file paths and
  // library versions, which help attackers, so they are shown in development only.
  res.status(500).json({
    message: 'Something went wrong on our side',
    ...(config.isProduction ? {} : { error: err.message, stack: err.stack }),
  });
}
