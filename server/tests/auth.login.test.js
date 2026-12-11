import test from "node:test";
import assert from "node:assert/strict";

import { createAuthService } from "../services/auth.service.js";

test("returns invalid credentials when no account matches", async () => {
  const authService = createAuthService({
    userRepository: {
      async findUserByEmailLogin(email) {
        assert.equal(email, "missing@example.com");
        return null;
      },
    },
    passwordHasher: {
      async verifyPassword() {
        assert.fail("Password verification must not run without a user");
      },
    },
  });

  const result = await authService.loginUser({
    email: "Missing@example.com",
    password: "example-password",
  });

  assert.deepEqual(result, {
    ok: false,
    reason: "INVALID_CREDENTIALS",
    message: "Invalid email or password",
  });
});
