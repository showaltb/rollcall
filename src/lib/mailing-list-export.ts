export type Recipient = {
  firstName: string
  lastName: string
  email: string
}

export function isAdultEligibleForMailingListExport(adult: {
  excludeFromMailingLists: boolean
}): boolean {
  return !adult.excludeFromMailingLists
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function formatRecipient(
  firstName: string,
  lastName: string,
  email: string
): string {
  const fullName = `${firstName.trim()} ${lastName.trim()}`
    .replace(/\s+/g, " ")
    .trim()

  return `"${fullName}" <${email}>`
}

export function toExportLines(recipients: Recipient[]): string[] {
  const uniqueRecipients = new Map<string, Recipient>()
  for (const recipient of recipients) {
    if (!uniqueRecipients.has(recipient.email)) {
      uniqueRecipients.set(recipient.email, recipient)
    }
  }

  return [...uniqueRecipients.values()]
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
}
