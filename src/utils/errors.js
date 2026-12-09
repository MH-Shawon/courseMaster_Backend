// Shared error helpers: services throw AppError with a status code,
// controllers answer with sendError(). Unexpected errors always get a
// generic 500 message so internal details (TypeErrors, Mongoose cast
// errors, regex errors) never leak to the client.

class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.statusCode = status;
    this.name = "AppError";
  }
}

const sendError = (res, err) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ message: err.message });
  }
  // Bad ObjectId in a URL param, e.g. /api/courses/not-a-valid-id
  if (err && err.name === "CastError") {
    return res.status(404).json({ message: "Resource not found" });
  }
  if (err && err.name === "ValidationError") {
    return res.status(400).json({ message: "Validation failed" });
  }
  // Duplicate key (e.g. double enrolment racing the unique index)
  if (err && err.code === 11000) {
    return res.status(409).json({ message: "Duplicate record" });
  }
  console.error(err);
  return res.status(500).json({ message: "Something went wrong" });
};

// page/limit from a query string, sanitised and capped.
const parsePagination = (query = {}, defaultLimit = 20) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

module.exports = { AppError, sendError, parsePagination };
