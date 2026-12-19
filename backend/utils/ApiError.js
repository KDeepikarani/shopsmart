// A small error class that carries an HTTP status code.
class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
module.exports = ApiError;
