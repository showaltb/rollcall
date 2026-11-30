import "dotenv/config"
import { PrismaLibSql } from "@prisma/adapter-libsql"
import { PrismaClient } from "../generated/prisma/client.js"

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set in the environment.")
}

const adapter = new PrismaLibSql({
  url: databaseUrl
})

export function createPrismaClient(): PrismaClient {
  return new PrismaClient({ adapter })
}
