import 'dotenv/config';
import { MongoClient } from 'mongodb';

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const username = encodeURIComponent(requiredEnv('DB_USER'));
const password = encodeURIComponent(requiredEnv('DB_PASS'));
export const client = new MongoClient(
  `mongodb://${username}:${password}@ac-mmcgsdf-shard-00-00.m4xd1qi.mongodb.net:27017,ac-mmcgsdf-shard-00-01.m4xd1qi.mongodb.net:27017,ac-mmcgsdf-shard-00-02.m4xd1qi.mongodb.net:27017/?ssl=true&replicaSet=atlas-wbfsly-shard-0&authSource=admin`,
);

export async function connectToMongoDB() {
  await client.connect();
  console.log('Connected to MongoDB.');
  return client;
}

export const db = client.db('railwayDB');

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}