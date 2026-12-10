import test from "node:test";
import assert from "node:assert/strict";

import { createAuthService } from "../services/auth.service.js";

test("registers a new user", async () => {
  const fakeRepository = {
    async findUserByEmail(email) {
      return null;
    },

    async createUser(user) {
      return "user_001";
    },
  };

  const fakePasswordHasher = {
    async hashPassword(password) {
      return "fake-password-hash";
    },
  };

  const authService = createAuthService({
    userRepository: fakeRepository,
    passwordHasher: fakePasswordHasher,
  });

  const result = await authService.registerUser({
    name: "John",
    email: "JOHN@example.com",
    password: "MyPracticePassword123",
  });

  assert.equal(result.ok, true);

  assert.equal(result.user.email, "john@example.com");

  assert.equal(result.user.id, "user_001");

  assert.equal(result.user.passwordHash, undefined);
});

/* test("rejects duplicate registration", async () => {
  // ARRANGE

  const fakeRepository = {
    async findUserByEmail() {
      return { _id: "existing_user" };
    },

    async createUser() {
      assert.fail("User insertion should not occur");
    },
  };

  const fakePasswordHasher = {
    async hashPassword() {
      assert.fail("Password hashing should not occur");
    },
  };

  const authService = createAuthService({
    userRepository: fakeRepository,
    passwordHasher: fakePasswordHasher,
  });

  // ACT

  const result = await authService.registerUser({
    name: "John",
    email: "john@example.com",
    password: "MyPracticePassword123",
  });

  // ASSERT

  assert.equal(result.ok, false);
  assert.equal(result.reason, "EMAIL_EXISTS");
});

test("handles a duplicate insertion conflict", async () => {
  let hashCalls = 0;
  let insertCalls = 0;

  const fakeRepository = {
    async findUserByEmail() {
      return null;
    },

    async createUser() {
      insertCalls++;
      return null;
    },
  };

  const fakePasswordHasher = {
    async hashPassword() {
      hashCalls++;
      return "fake-hash";
    },
  };

  const authService = createAuthService({
    userRepository: fakeRepository,
    passwordHasher: fakePasswordHasher,
  });

  const result = await authService.registerUser({
    name: "John",
    email: "john@example.com",
    password: "MyPracticePassword123",
  });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "EMAIL_EXISTS");

  assert.equal(hashCalls, 1);
  assert.equal(insertCalls, 1);
});
test("propagates database failures", async () => {
  const fakeRepository = {
    async findUserByEmail() {
      throw new Error("Database unavailable");
    },
  };

  const fakePasswordHasher = {
    async hashPassword() {
      assert.fail("Hashing should not occur");
    },
  };

  const authService = createAuthService({
    userRepository: fakeRepository,
    passwordHasher: fakePasswordHasher,
  });

  await assert.rejects(
    () =>
      authService.registerUser({
        name: "John",
        email: "john@example.com",
        password: "MyPracticePassword123",
      }),
    /Database unavailable/,
  );
});
 */
