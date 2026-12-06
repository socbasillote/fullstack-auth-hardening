import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri);

const db = client.db(process.env.DB_NAME);

async function connectDB() {
  await client.connect();

  await db.command({ ping: 1 });

  console.log("MongoDB connected");
}

async function closeDB() {
  await client.close();
}

export { db, connectDB, closeDB };
