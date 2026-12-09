const errorHandler = (err, req, res, next) => {
  console.error(err);

  const status = err.statusCode || 500;
  // Never send internal error details to the client for a 500: the
  // message is a generic one, whatever the environment.
  const message = status === 500 ? "Internal server error" : (err.message || "Server error");

  const response = { message };

  // Include stack trace in development only.
  if (process.env.NODE_ENV === "development") {
    response.stack = err.stack;
  }

  res.status(status).json(response);
};

module.exports = errorHandler;
