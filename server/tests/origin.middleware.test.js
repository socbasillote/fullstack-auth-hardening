import test from "node:test";
import assert from "node:assert/strict";

function runMiddleware(middleware, method, origin) {
  let nextCalled = false;
  const response = {
    statusCode: undefined,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  middleware(
    {
      method,
      get: () => origin,
    },
    response,
    () => {
      nextCalled = true;
    },
  );

  return { nextCalled, ...response };
}

const originalClientOrigin = process.env.CLIENT_ORIGIN;
delete process.env.CLIENT_ORIGIN;
const developmentMiddleware = await import(
  "../middleware/origin.middleware.js?development-origin-test"
);
process.env.CLIENT_ORIGIN = "https://app.example.com";
const configuredMiddleware = await import(
  "../middleware/origin.middleware.js?configured-origin-test"
);

if (originalClientOrigin === undefined) {
  delete process.env.CLIENT_ORIGIN;
} else {
  process.env.CLIENT_ORIGIN = originalClientOrigin;
}

test("allows the Vite development origin and rejects other origins", () => {
  assert.equal(developmentMiddleware.trustedOrigin, "http://localhost:5173");
  assert.equal(
    runMiddleware(
      developmentMiddleware.requireTrustedOrigin,
      "POST",
      "http://localhost:5173",
    ).nextCalled,
    true,
  );

  const result = runMiddleware(
    developmentMiddleware.requireTrustedOrigin,
    "POST",
    "http://localhost:8080",
  );
  assert.equal(result.statusCode, 403);
  assert.deepEqual(result.body, { message: "Untrusted request origin" });
});

test("uses CLIENT_ORIGIN when configured", () => {
  assert.equal(
    configuredMiddleware.trustedOrigin,
    "https://app.example.com",
  );
  assert.equal(
    runMiddleware(
      configuredMiddleware.requireTrustedOrigin,
      "POST",
      "https://app.example.com",
    ).nextCalled,
    true,
  );
});
