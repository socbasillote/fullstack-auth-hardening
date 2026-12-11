import { Router } from "express";

import { loginUser, register, logout } from "../controllers/auth.controller.js";
import {
  loginLimiter,
  registerLimiter,
} from "../middleware/rate-limit.middleware.js";

const router = Router();

router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, loginUser);
router.post("/logout", logout);

export default router;
