// One central place that turns every error into a clean JSON response.
exports.notFound = (req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || 500, message = err.message || 'Server error';
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message)[0]; }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid value for ' + err.path; }
  else if (err.code === 11000) { status = 409; message = 'That record already exists (' + Object.keys(err.keyValue || {}).join(', ') + ').'; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Invalid JSON sent to the server.'; }
  else if (/CORS/.test(message)) { status = 403; }
  else if (err.code === 'LIMIT_FILE_SIZE') { status = 400; message = 'Image is too large (max 5 MB).'; }
  if (status >= 500) { console.error('❌', err); if (process.env.NODE_ENV === 'production') message = 'Something went wrong on the server.'; }
  res.status(status).json({ success: false, message });
};
