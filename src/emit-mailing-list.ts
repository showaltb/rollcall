import {
  isAdultEligibleForMailingListExport,
  normalizeEmail,
  type Recipient,
  toExportLines
} from "./lib/mailing-list-export.js"
import { createPrismaClient } from "./prisma-client.js"

async function main(): Promise<void> {
  const requestedLists = process.argv
    .slice(2)
    .map((value) => value.trim())
    .filter((value) => value.length > 0 && value !== "--")

  if (requestedLists.length === 0) {
    console.error(
      'Usage: pnpm emit:mailing-list -- "List Name" ["Another List" ...]'
    )
    process.exit(1)
  }

  const prisma = createPrismaClient()

  let recipients: Recipient[] = []
  try {
    const mailingLists = await prisma.mailingList.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" }
    })
    const knownLists = new Set(mailingLists.map((list) => list.name))
    const unknownLists = requestedLists
      .filter((name) => !knownLists.has(name))
      .sort((a, b) => a.localeCompare(b))

    if (unknownLists.length > 0) {
      console.error("Unknown mailing list name(s):")
      for (const name of unknownLists) {
        console.error(`- ${name}`)
      }
      console.error("Available mailing lists:")
      for (const list of mailingLists) {
        console.error(`- ${list.name}`)
      }
      process.exitCode = 1
      return
    }
    const linkedAdults = await prisma.adult.findMany({
      where: {
        emailaddress: { not: null },
        adultPositions: {
          some: {
            position: {
              mailingListPositions: {
                some: {
                  mailingList: {
                    name: { in: requestedLists }
                  }
                }
              }
            }
          }
        }
      },
      select: {
        firstname: true,
        lastname: true,
        emailaddress: true,
        excludeFromMailingLists: true
      }
    })

    recipients = linkedAdults
      .filter(isAdultEligibleForMailingListExport)
      .map((adult) => ({
        firstName: adult.firstname ?? "",
        lastName: adult.lastname ?? "",
        email: normalizeEmail(adult.emailaddress ?? "")
      }))
      .filter((recipient) => recipient.email.length > 0)
  } finally {
    await prisma.$disconnect()
  }

  const lines = toExportLines(recipients)

  for (const line of lines) {
    process.stdout.write(`${line}\n`)
  }
}

await main()
