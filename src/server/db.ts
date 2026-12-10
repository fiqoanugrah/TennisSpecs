import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const developmentGlobal = globalThis as typeof globalThis & { tennisSpecsDb?: PrismaClient };
let database: PrismaClient | undefined;

export function getDb(): PrismaClient {
  const existing = database ?? developmentGlobal.tennisSpecsDb;
  if (existing) return existing;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL diperlukan untuk mengakses data TennisSpecs.");

  database = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  if (process.env.NODE_ENV !== "production") developmentGlobal.tennisSpecsDb = database;
  return database;
}
