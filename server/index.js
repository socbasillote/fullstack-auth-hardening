import express from "express";
import cors from "cors";
import { db, connectDB } from "./db.js";
import argon2 from "argon2";
import { isValidEmail } from "./helper.js";

import { ObjectId } from "mongodb";

import session from "express-session";
import MongoStore from "connect-mongo";
import helmet from "helmet";
import authRoutes from "./routes/auth.routes.js";

import {
  requireAuth,
  requireRole,
  requireOwnerOrAdmin,
} from "./middleware/auth.middleware.js";

import { errorHandler } from "./middleware/error.middleware.js";
import { requestLogger } from "./middleware/logger.middleware.js";
import {
  requireTrustedOrigin,
  trustedOrigin,
} from "./middleware/origin.middleware.js";

const app = express();

app.use(helmet());

if (process.env.BEHIND_PROXY === "true") {
  app.set("trust proxy", 1);
}

const PORT = process.env.PORT || 3000;

const users = db.collection("users");

let server;
let isShuttingDown = false;

app.use(
  cors({
    origin: trustedOrigin,
    credentials: true,
  }),
);

app.use(
  express.json({
    limit: "16kb",
  }),
);

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is required");
}

app.use(requestLogger);

app.use("/api", requireTrustedOrigin);
app.use(
  session({
    name: "sid",

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      dbName: process.env.DB_NAME,
      collectionName: "sessions",
    }),

    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60,
    },
  }),
);

app.get("/", (req, res) => {
  res.json({
    message: "Backend is running",
  });
});

app.get("/api/health", async (req, res) => {
  try {
    await db.command({ ping: 1 });

    res.json({
      status: "healthy",
      database: "connected",
    });
  } catch (error) {
    res.status(503).json({
      status: "unavailable",
      database: "disconnected",
    });
  }
});

app.get("/api/health/ready", async (req, res) => {
  if (isShuttingDown) {
    return res.status(503).json({
      status: "shutting_down",
    });
  }

  try {
    await db.command({ ping: 1 });

    res.status(200).json({
      status: "ready",
    });
  } catch {
    res.status(503).json({
      status: "not_ready",
    });
  }
});

app.use("/api/auth", authRoutes);

/* app.post("/api/auth/login", async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");

    const { email, password } = req.body ?? {};

    //1. Validate input
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Invalid input",
      });
    }

    // 2. Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !password ||
      Array.from(password).length > 128
    ) {
      return res.status(400).json({
        message: "Invalid input",
      });
    }

    // 3. Retrieve user
    const user = await users.findOne({
      email: normalizedEmail,
    });

    // 4. Verify password

    const passwordHash = user?.passwordHash;

    const isValid = await argon2.verify(passwordHash, password);

    if (!user?.passwordHash || !isValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // 5. Regenerate session ID
    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    // 6. Store authenticated identity
    req.session.userId = user._id.toString();

    // 7. Save session to MongoDB
    await new Promise((resolve, reject) => {
      req.session.save((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    // 8. Return save response
    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login failed", error.name);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}); */

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.set("Cache-Control", "no-store");

  return res.status(200).json({
    user: req.user,
  });
});

app.get(
  "/api/admin/dashboard",
  requireAuth,
  requireRole("admin"),
  (req, res) => {
    res.json({
      message: `Welcome to the admin dashboard`,
    });
  },
);

app.get(
  "/api/users/:userId",
  requireAuth,
  requireOwnerOrAdmin,
  async (req, res) => {
    try {
      // Todo: Retrieve the requested user profile
      const userId = req.params.userId;

      const user = await users.findOne(
        {
          _id: new ObjectId(userId),
        },
        {
          // Todo: exclude sensitive information
          projection: {
            password: 0,
            role: 0,
          },
        },
      );

      // TODO: Return 404 if the account doesn't exist
      if (!user) {
        return res.status(404).json({
          message: "User not found.",
        });
      }

      // TODO: Return the appropriate response
      return res.status(200).json({
        message: "User profile retrieved successfully.",
        user,
      });
    } catch (error) {
      console.error("Error retrieving user profile:", error);

      return res.status(500).json({
        mesasge: "Internal server error.",
      });
    }
  },
);

app.get("/api/dashboard", requireAuth, (req, res) => {
  res.json({
    message: `Welcome, ${req.user.name}`,
  });
});

app.get("/api/settings", requireAuth, (req, res) => {
  res.json({
    email: req.user.email,
  });
});

app.use(errorHandler);

async function startServer() {
  try {
    await connectDB();

    await users.createIndex({ email: 1 }, { unique: true });

    server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`Received ${signal}`);

  console.log("Graceful shutdown started");

  const forceShutdown = setTimeout(() => {
    console.error("Shutdown deadline exceeded");

    server?.closeAllConnections();

    process.exit(1);
  }, 15000);

  try {
    // 1. Stop accepting new connections
    // Wait for ongoing HTTP requests to finish.

    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) return reject(error);

          resolve();
        });
      });
    }

    // 2. Release sesion store resources

    await sessionStorage.close();

    // 3. Release aplication database resources

    await closeDB();

    // 4. Exit sucessfully
    clearTimeout(forceShutdown);

    console.log("Graceful shutdown completed");

    process.exit(0);
  } catch (error) {
    clearTimeout(forceShutdown);

    console.error("Shutdown failed", error.name);

    process.exit(1);
  }
}

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});

startServer();
