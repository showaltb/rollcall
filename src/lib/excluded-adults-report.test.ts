import { describe, expect, it } from "vitest"

import { createExcludedAdultReportRows } from "./excluded-adults-report.js"

describe("createExcludedAdultReportRows", () => {
  it("formats names and email addresses and sorts by name", () => {
    expect(
      createExcludedAdultReportRows([
        {
          memberid: "2",
          firstname: "Zoe",
          lastname: "Able",
          emailaddress: "  zoe@example.com "
        },
        {
          memberid: "1",
          firstname: "Amy",
          lastname: "Able",
          emailaddress: null
        }
      ])
    ).toEqual([
      {
        memberid: "1",
        name: "Amy Able",
        email: ""
      },
      {
        memberid: "2",
        name: "Zoe Able",
        email: "zoe@example.com"
      }
    ])
  })

  it("uses the member ID when the name is missing", () => {
    expect(
      createExcludedAdultReportRows([
        {
          memberid: "M123",
          firstname: null,
          lastname: null,
          emailaddress: "member@example.com"
        }
      ])
    ).toEqual([
      {
        memberid: "M123",
        name: "M123",
        email: "member@example.com"
      }
    ])
  })
})
