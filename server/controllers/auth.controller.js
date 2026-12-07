import { registerUser } from "../services/auth.service.js";

export async function register(req, res) {
  try {
    const result = await registerUser(req.body);

    if (!result.ok) {
      const status = result.reason === "EMAIL_EXISTS" ? 409 : 400;

      return res.status(status).json({
        message: result.message,
      });
    }

    return res.status(201).json({
      message: "Registration successful",
      user: result.user,
    });
  } catch (error) {
    console.error("Registration failed", error.name);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}
