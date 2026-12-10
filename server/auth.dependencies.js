import { createAuthService } from "./services/auth.service.js";

import * as userRepository from "./repositories/user.repository.js";

import * as passwordHasher from "./security/password.js";

export const authService = createAuthService({
  userRepository,
  passwordHasher,
});
