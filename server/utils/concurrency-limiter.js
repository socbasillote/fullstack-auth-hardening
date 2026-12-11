export function createConcurrencyLimiter(maxConcurrent) {
  if (!Number.isInteger(maxConcurrent) || maxConcurrent < 1) {
    throw new Error("Invalid concurrency limit");
  }

  let active = 0;

  async function run(task) {
    if (active >= maxConcurrent) {
      const error = new Error("Server is busy");

      error.code = "CAPACITY_EXCEEDED";

      throw error;
    }

    active++;

    try {
      return await task();
    } finally {
      active--;
    }
  }

  function getStats() {
    return {
      active,
      maxConcurrent,
    };
  }

  return {
    run,
    getStats,
  };
}
