import { createPrismaClient } from "./prisma-client.js"

type Recipient = {
  firstName: string
  lastName: string
  email: string
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function formatRecipient(
  firstName: string,
  lastName: string,
  email: string
): string {
  const fullName = `${firstName.trim()} ${lastName.trim()}`
    .replace(/\s+/g, " ")
    .trim()
  return `"${fullName}" <${email}>`
}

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
        emailaddress: true
      }
    })

    recipients = linkedAdults
      .map((adult) => ({
        firstName: adult.firstname ?? "",
        lastName: adult.lastname ?? "",
        email: normalizeEmail(adult.emailaddress ?? "")
      }))
      .filter((recipient) => recipient.email.length > 0)
  } finally {
    await prisma.$disconnect()
  }

  const uniqueRecipients = new Map<string, Recipient>()
  for (const recipient of recipients) {
    if (!uniqueRecipients.has(recipient.email)) {
      uniqueRecipients.set(recipient.email, recipient)
    }
  }

  const lines = [...uniqueRecipients.values()]
    .sort((a, b) => {
      const lastNameCompare = a.lastName.localeCompare(b.lastName)
      if (lastNameCompare !== 0) {
        return lastNameCompare
      }

      const firstNameCompare = a.firstName.localeCompare(b.firstName)
      if (firstNameCompare !== 0) {
        return firstNameCompare
      }

      return a.email.localeCompare(b.email)
    })
    .map((recipient) =>
      formatRecipient(recipient.firstName, recipient.lastName, recipient.email)
    )

  for (const line of lines) {
    process.stdout.write(`${line}\n`)
  }
}

await main()
