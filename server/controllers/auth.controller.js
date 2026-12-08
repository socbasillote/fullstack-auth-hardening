import { registerUser, loginService } from "../services/auth.service.js";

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

export async function loginUser(req, res) {
  try {
    res.set("Cache-Control", "no-store");

    // 1. Authenticate user
    const result = await loginService(req.body);

    if (!result.ok) {
      const status = result.reason === "INVALID_INPUT" ? 400 : 401;

      return res.status(status).json({ message: result.message });
    }

    // 2. Regenerate session ID
    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    // 3. Store authenticated identity
    req.session.userId = result.user.id;

    // 4. Save session
    await new Promise((resolve, reject) => {
      req.session.save((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    // 5. Return response
    return res.status(200).json({
      message: "Login successful",
      user: result.user,
    });
  } catch (error) {
    console.error("Login failed", error.name);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function logout(req, res) {
  try {
    res.set("Cache-Control", "no-store");

    await new Promise((resolve, reject) => {
      req.session.destroy((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    res.clearCookie("sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.log("Logout failed:", error);

    return res.status(500).json({
      message: "Logout failed",
    });
  }
}
