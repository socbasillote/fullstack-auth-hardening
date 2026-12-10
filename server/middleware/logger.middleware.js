import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

export function requestLogger(req, res, next) {
  const requestId = randomUUID();
  const startTime = performance.now();

  req.requestId = requestId;

  res.setHeader("X-Request-ID", requestId);

  res.once("finish", () => {
    const duration = performance.now() - startTime;

    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        requestId,
        method: req.method,
        status: res.statusCode,
        durationMs: Number(duration.toFixed(2)),
      }),
    );
  });

  next();
}
