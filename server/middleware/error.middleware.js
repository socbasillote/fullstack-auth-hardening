export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
      level: "error",
      errorName: err.name,
      errorCode: err.code,
    }),
  );
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON",
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body too large",
    });
  }

  if (err.code === "CAPACITY_EXCEEDED") {
    res.setHeader("Retry-After", "2");

    return res.status(503).json({
      message: "Server is busy. Try again later.",
    });
  }

  return res.status(500).json({
    message: "Internal server error",
  });
}
