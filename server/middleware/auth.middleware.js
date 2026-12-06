import { ObjectId } from "mongodb";
import { db } from "../db";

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
