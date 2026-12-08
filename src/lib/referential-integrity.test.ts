import { describe, expect, it } from "vitest"

import { assertNoJoinReferences } from "./referential-integrity.js"

describe("assertNoJoinReferences", () => {
  it("does not throw when no join references exist", () => {
    expect(() =>
      assertNoJoinReferences("position", [
        { joinTable: "adult_positions", referenceCount: 0 },
        { joinTable: "mailing_list_positions", referenceCount: 0 }
      ])
    ).not.toThrow()
  })

  it("throws when join references exist", () => {
    expect(() =>
      assertNoJoinReferences("position", [
        { joinTable: "adult_positions", referenceCount: 1 }
      ])
    ).toThrow(
      "Cannot delete position because it is referenced by adult_positions."
    )
  })
})
