// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { AppSidebar } from "./app-sidebar.js"

describe("AppSidebar", () => {
  it("allows the desktop sidebar to collapse and expand", () => {
    render(<AppSidebar />)

    const collapseButton = screen.getByRole("button", {
      name: "Collapse sidebar"
    })
    fireEvent.click(collapseButton)

    expect(
      screen.getByRole("button", { name: "Expand sidebar" })
    ).toBeInTheDocument()
  })
})
