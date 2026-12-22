export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const statusCode = err.statusCode || err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'A record with this identifier already exists.' });
  }

  if (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR') {
    return res.status(503).json({
      message: 'Database connection unavailable. Please check MySQL configuration in backend/.env.',
    });
  }

  console.error('[API Error]', err);

  return res.status(statusCode).json({
    message: statusCode >= 500 && isProd ? 'Internal server error' : err.message || 'Internal server error',
  });
}
