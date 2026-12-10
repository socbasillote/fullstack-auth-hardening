import {
  findUserByEmail,
  createUser,
  findUserByEmailLogin,
} from "../repositories/user.repository.js";

import argon2 from "argon2";

export function createAuthService({ userRepository, passwordHasher }) {
  async function registerUser(input) {
    const { name, email, password } = input ?? {};

    // Type validation
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return {
        ok: false,
        reason: "INVALID_INPUT",
        message: "All fields must be strings",
      };
    }

    // Normalization
    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLocaleLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const passwordLength = Array.from(password).length;

    // Value validation
    if (
      !normalizedName ||
      normalizedName.length > 100 ||
      normalizedEmail.length > 254 ||
      !emailPattern.test(normalizedEmail) ||
      passwordLength < 5 ||
      passwordLength > 128
    ) {
      return {
        ok: false,
        reason: "INVALID_INPUT",
        message: "Invalid name, email or password",
      };
    }

    // Check existing account
    const existingUser = await userRepository.findUserByEmail(normalizedEmail);

    if (existingUser) {
      return {
        ok: false,
        reason: "EMAIL_EXISTS",
        message: "Email is already registered",
      };
    }

    // Hash password
    const passwordHash = await passwordHasher.hashPassword(password);

    const user = {
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
      role: "user",
      createdAt: new Date(),
    };

    // Persist user
    const userId = await userRepository.createUser(user);

    if (userId === null) {
      return {
        ok: false,
        reason: "EMAIL_EXISTS",
        message: "Email is already regsitered",
      };
    }

    return {
      ok: true,
      user: {
        id: userId.toString(),
        name: user.name,
        email: user.email,
      },
    };
  }

  return {
    registerUser,
  };
}
export async function loginService(input) {
  const { email, password } = input ?? {};

  // Input validation
  if (typeof email !== "string" || typeof password !== "string") {
    return {
      ok: false,
      reason: "INVALID_INPUT",
      message: "Invalid input",
    };
  }

  // Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  if (
    !normalizedEmail ||
    normalizedEmail.length > 254 ||
    !password ||
    Array.from(password).length > 128
  ) {
    return {
      ok: false,
      reason: "INVALID_INPUT",
      message: "Invalid input",
    };
  }

  const user = await findUserByEmailLogin(normalizedEmail);
  console.log(user.passwordHash);

  if (!user || !user.passwordHash) {
    return {
      ok: false,
      reason: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    };
  }

  const isValid = await argon2.verify(user.passwordHash, password);

  if (!isValid) {
    return {
      ok: false,
      reason: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    };
  }

  return {
    ok: true,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    },
  };
}
