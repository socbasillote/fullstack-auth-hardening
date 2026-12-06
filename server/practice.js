import { db, connectDB, closeDB } from "./db.js";

async function practice() {
  try {
    await connectDB();

    const users = db.collection("practice_users");

    const result = await users.insertOne({
      name: "John Doe",
      email: "john@example.com",
      createdAt: new Date(),
    });

    console.log("Inserted ID:", result.insertedId);

    const user = await users.findOne({
      _id: result.insertedId,
    });

    console.log("User found:", user);
  } finally {
    await closeDB();
  }
}

async function getUser() {
  try {
    await connectDB();

    const users = db.collection("practice_users");

    const result = await users.findOne({
      email: "john@example.com",
    });

    if (!result) {
      console.log("no user");
      return;
    }
    console.log(`User found ${result.name}`);
  } finally {
    await closeDB();
  }
}

async function updateUser() {
  try {
    await connectDB();

    const users = db.collection("practice_users");

    const result = await users.updateOne(
      { email: "john@example.com" },
      { $set: { email: "changeEmail@g.com" } },
    );

    console.log("Email changed!");
    console.log(result);
    console.log("Matched:", result.matchedCount);
    console.log("Modified:", result.modifiedCount);
    //console.log(users.email);
  } finally {
    await closeDB();
  }
}

async function insertUser() {
  try {
    await connectDB();

    const addUser = db.collection("practice_users");

    const user = await addUser.insertOne({
      name: "Soc",
      email: "soc123@gmail.com",
      createdAt: new Date(),
    });

    console.log(`User created ${user.name}`);
  } finally {
    await closeDB();
  }
}

async function getUsers() {
  try {
    const users = db.collection("practice_users");

    const alluser = await users
      .find({}, { projection: { name: 1, _id: 0 } })
      .toArray();

    console.log(alluser);
  } finally {
    await closeDB();
  }
}

getUsers();
