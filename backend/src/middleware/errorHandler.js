function notFoundHandler(req, res) {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;

  if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ER_ACCESS_DENIED_ERROR') {
    return res.status(503).json({
      error: 'Database connection unavailable. Please verify MySQL is running and check backend/.env credentials.',
      code: err.code,
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      error: 'A record with these details already exists.',
      code: err.code,
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Uploaded payload is too large. Please choose a smaller image.' });
  }

  if (status >= 500) {
    console.error('[API Error]', err);
  }

  return res.status(status).json({
    error: status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : (err.message || 'An unexpected error occurred.'),
  });
}

module.exports = { notFoundHandler, errorHandler };
