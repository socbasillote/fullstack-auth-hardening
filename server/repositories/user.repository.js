import { db } from "../db.js";
const users = db.collection("users");

export async function findUserByEmail(email) {
  return users.findOne({ email }, { projection: { _id: 1 } });
}

export async function createUser(user) {
  try {
    const result = await users.insertOne(user);

    return result.insertedId;
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email === 1) {
      return null;
    }

    throw error;
  }
}

export async function findUserByEmailLogin(email) {
  return users.findOne({ email });
}
