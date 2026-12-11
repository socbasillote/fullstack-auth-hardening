import argon2 from "argon2";
import { createConcurrencyLimiter } from "../utils/concurrency-limiter.js";

const hashingLimiter = createConcurrencyLimiter(4);

export async function hashPassword(password) {
  return hashingLimiter.run(() => {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
  });
}

export async function verifyPassword(hash, password) {
  return hashingLimiter.run(() => {
    return argon2.verify(hash, password);
  });
}

export function getHashingStats() {
  return hashingLimiter.getStats();
}
