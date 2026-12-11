import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

test("concurrent registration creates only one account", async () => {
  // ARRANGE

  assert.equal(process.env.DB_NAME, "fullstack_auth_test");

  const client = new MongoClient(process.env.MONGODB_URI);

  try {
    await client.connect();

    const db = client.db(process.env.DB_NAME);
    const users = db.collection("users");

    const email = `test-${randomUUID()}@example.com`;

    const input = {
      name: "Test User",
      email,
      password: "MyPracticePassword123",
    };

    const totalRequests = 20;

    // ACT

    const requests = Array.from({ length: totalRequests }, async () => {
      const response = await fetch("http://localhost:3001/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:5173",
        },
        body: JSON.stringify(input),
      });

      await response.text();

      return response.status;
    });

    const statuses = await Promise.all(requests);

    // ASSERT

    const successful = statuses.filter((status) => status === 201).length;

    const conflicts = statuses.filter((status) => status === 409).length;

    const count = await users.countDocuments({
      email,
    });

    console.log({
      totalRequests,
      successful,
      conflicts,
      databaseRecords: count,
    });

    assert.equal(successful, 1);
    assert.equal(conflicts, totalRequests - 1);
    assert.equal(count, 1);
  } finally {
    await client.close();
  }
});
