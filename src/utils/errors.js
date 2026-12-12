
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
  if (err && err.name === "CastError") {
    return res.status(404).json({ message: "Resource not found" });
  }
  if (err && err.name === "ValidationError") {
    return res.status(400).json({ message: "Validation failed" });
  }
  if (err && err.code === 11000) {
    return res.status(409).json({ message: "Duplicate record" });
  }
  console.error(err);
  return res.status(500).json({ message: "Something went wrong" });
};

const parsePagination = (query = {}, defaultLimit = 20) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

module.exports = { AppError, sendError, parsePagination };
