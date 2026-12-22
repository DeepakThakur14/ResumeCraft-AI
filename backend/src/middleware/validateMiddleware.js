export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({
        message: details[0]?.message || 'Validation failed',
        errors: details,
      });
    }
    req.body = parsed.data;
    return next();
  };
}
