import { describe, expect, it } from "vitest"

import {
  formatRecipient,
  isAdultEligibleForMailingListExport,
  normalizeEmail,
  toExportLines
} from "./mailing-list-export.js"

describe("mailing list export helpers", () => {
  it("excludes adults marked for mailing list export exclusion", () => {
    expect(
      isAdultEligibleForMailingListExport({
        excludeFromMailingLists: true
      })
    ).toBe(false)
    expect(
      isAdultEligibleForMailingListExport({
        excludeFromMailingLists: false
      })
    ).toBe(true)
  })

  it("normalizes email casing and whitespace", () => {
    expect(normalizeEmail("  USER@Example.COM  ")).toBe("user@example.com")
  })

  it("formats recipients with full-name email syntax", () => {
    expect(formatRecipient(" Ada ", " Lovelace ", "ada@example.com")).toBe(
      '"Ada Lovelace" <ada@example.com>'
    )
  })

  it("deduplicates by email and sorts by last then first then email", () => {
    const lines = toExportLines([
      { firstName: "Amy", lastName: "Zeal", email: "amy@example.com" },
      { firstName: "Bob", lastName: "Able", email: "bob@example.com" },
      { firstName: "Beth", lastName: "Able", email: "beth@example.com" },
      { firstName: "Bob Duplicate", lastName: "Able", email: "bob@example.com" }
    ])

    expect(lines).toEqual([
      '"Beth Able" <beth@example.com>',
      '"Bob Able" <bob@example.com>',
      '"Amy Zeal" <amy@example.com>'
    ])
  })
})
