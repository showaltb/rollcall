import { describe, expect, it } from "vitest"

import {
  canonicalizeEmailAddress,
  requireCanonicalEmailAddress
} from "./email-canonicalization.js"

describe("email canonicalization", () => {
  it("normalizes equivalent gmail aliases to a canonical value", () => {
    expect(canonicalizeEmailAddress(" User.Name+tag@googlemail.com ")).toBe(
      "username@gmail.com"
    )
  })

  it("returns null for invalid addresses", () => {
    expect(canonicalizeEmailAddress("not-an-email")).toBeNull()
  })

  it("throws for invalid address when canonical is required", () => {
    expect(() => requireCanonicalEmailAddress("not-an-email")).toThrow(
      "Please provide a valid email address."
    )
  })
})
