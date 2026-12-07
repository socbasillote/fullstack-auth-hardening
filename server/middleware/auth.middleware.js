import { ObjectId } from "mongodb";
import { db } from "../db.js";

const users = db.collection("users");

export async function requireAuth(req, res, next) {
  try {
    const userId = req.session?.userId;

    if (typeof userId !== "string" || !ObjectId.isValid(userId)) {
      return res.status(401).json({
        message: "Not authenticated",
      });
    }

    const user = await users.findOne(
      {
        _id: new ObjectId(userId),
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

    req.user = user;

    next();
  } catch (error) {
    console.error("Authentication failed", error.name);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export function requireRole(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        message: "Not atuhenticated",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Forbidden",
      });
    }

    next();
  };
}

export async function requireOwnerOrAdmin(req, res, next) {
  try {
    const userId = req.session?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized. Please log in.",
      });
    }

    // TODO 2: Retrieve target user ID from req.params
    const targetUserId = req.params.userId;

    if (!ObjectId.isValid(targetUserId)) {
      return res.status(400).json({
        message: "Invalid user ID.",
      });
    }

    const user = await users.findOne(
      {
        _id: new ObjectId(userId),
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
        message: "Authentiated user not found.",
      });
    }

    // TODO 4: Check if the user is an administrator
    const isAdmin = user.role === "admin";

    // Todo: check if the user owns the resource
    const isOwner = userId.toString() === targetUserId.toString();

    // Todo 6: reject unauthorized access
    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        message:
          "Forbidden. You do not have permission to access this resource.",
      });
    }

    // Todo 7: Continue to the route handler
    next();
  } catch (error) {
    console.error("Authorization error:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
}
