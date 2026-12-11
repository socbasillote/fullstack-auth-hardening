import { rateLimit } from "express-rate-limit";

export const loginLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: 5,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  message: {
    message: "Too many login attempts. Try again later.",
  },
});

export const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  message: {
    message: "Too many registration attempts.",
  },
});
