import emailAddresses from "email-addresses"
import { normalizeEmail as normalizeEmailAddress } from "email-normalizer"

export function canonicalizeEmailAddress(email: string): string | null {
  const parsedEmail = emailAddresses.parseOneAddress(email.trim())
  if (parsedEmail?.type !== "mailbox") {
    return null
  }

  return normalizeEmailAddress({ email: parsedEmail.address })
}

export function requireCanonicalEmailAddress(email: string): string {
  const canonicalEmail = canonicalizeEmailAddress(email)
  if (!canonicalEmail) {
    throw new Error("Please provide a valid email address.")
  }

  return canonicalEmail
}
