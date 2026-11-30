import { PrismaLibSql } from "@prisma/adapter-libsql"
import { PrismaClient } from "../generated/prisma/client.js"

const adapter = new PrismaLibSql({
  url: process.env.DATABASE_URL ?? "file:./nolachuckey.db"
})

export function createPrismaClient(): PrismaClient {
  return new PrismaClient({ adapter })
}
