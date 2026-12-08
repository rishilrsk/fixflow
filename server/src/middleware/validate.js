// validate(schema): middleware factory that checks req.body against a zod schema.
//
// Usage in a route:  router.post('/login', validate(loginSchema), login)
//
// On success, req.body is REPLACED with the cleaned data (trimmed, lowercased,
// unknown fields removed), so controllers only ever see safe input.

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      return res.status(400).json({
        message: 'Please fix the highlighted fields',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        })),
      });
    }

    req.body = result.data;
    next();
  };
}
