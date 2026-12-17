class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    if (errors) this.errors = errors;
  }

  static badRequest(msg, errors) {
    return new ApiError(400, msg, errors);
  }
  static unauthorized(msg = 'Not authorized') {
    return new ApiError(401, msg);
  }
  static notFound(msg = 'Resource not found') {
    return new ApiError(404, msg);
  }
  static conflict(msg) {
    return new ApiError(409, msg);
  }
}

module.exports = ApiError;
