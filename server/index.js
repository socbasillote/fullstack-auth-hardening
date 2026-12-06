import express from "express";
import cors from "cors";
import { db, connectDB } from "./db.js";
import argon2 from "argon2";
import { isValidEmail } from "./helper.js";

import { ObjectId } from "mongodb";

import session from "express-session";
import MongoStore from "connect-mongo";

const app = express();

const PORT = 3000;

const users = db.collection("users");

let dummyPasswordHash;

dummyPasswordHash = await argon2.hash(
  "dummy-password-not-used-by-any-account",
  {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  },
);

app.use(
  cors({
    origin: "http://localhost:5173",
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

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "All fields must be strings",
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedName || !normalizedEmail || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // name validation
    if (normalizedName.length > 100) {
      return res.status(400).json({
        message: "Name is too long",
      });
    }

    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({
        message: "Invalid email address",
      });
    }

    const passwordLength = Array.from(password).length;

    if (passwordLength < 8 || passwordLength > 128) {
      return res.status(400).json({
        message: "Password must be 8-128 characters",
      });
    }

    const existingUser = await users.findOne(
      { email: normalizedEmail },
      { projection: { _id: 1 } },
    );

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already registered",
      });
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const user = {
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
      role: "user",
      createdAt: new Date(),
    };

    const result = await users.insertOne(user);

    return res.status(201).json({
      message: "Registration successful",
      user: {
        id: result.insertedId,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error);

    // handle MongoDB duplicate key error
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email is already registered",
      });
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
});

app.post("/api/auth/login", async (req, res) => {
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

    const passwordHash = user?.passwordHash ?? dummyPasswordHash;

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
});

app.get("/api/auth/me", async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");

    if (!req.session.userId) {
      return res.status(401).json({
        message: "Not authenticated",
      });
    }

    const user = await users.findOne(
      {
        _id: new ObjectId(req.session.userId),
      },
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
        },
      },
    );

    if (!user) {
      return res.status(401).json({
        message: "Invalid session",
      });
    }

    return res.status(200).json({
      user,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
});

app.post("/api/auth/logout", async (req, res) => {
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
});

async function startServer() {
  try {
    await connectDB();

    await users.createIndex({ email: 1 }, { unique: true });

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
