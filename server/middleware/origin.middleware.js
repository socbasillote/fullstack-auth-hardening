export const trustedOrigin =
  process.env.CLIENT_ORIGIN || "http://localhost:5173";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export function requireTrustedOrigin(req, res, next) {
  if (safeMethods.has(req.method)) {
    return next();
  }

  const origin = req.get("Origin");

  if (origin !== trustedOrigin) {
    return res.status(403).json({
      message: "Untrusted request origin",
    });
  }

  next();
}
