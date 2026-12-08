// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest"
import type { ColumnDef } from "@tanstack/react-table"
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { DataTable } from "./data-table.js"

type TestRow = {
  id: string
  name: string
}

const columns: ColumnDef<TestRow, unknown>[] = [
  {
    accessorKey: "name",
    header: "Name"
  }
]

describe("DataTable", () => {
  it("renders rows and selects a row on click", () => {
    const onSelectRow = vi.fn()
    render(
      <DataTable<TestRow>
        columns={columns}
        rows={[
          { id: "1", name: "Alpha" },
          { id: "2", name: "Bravo" }
        ]}
        getRowId={(row) => row.id}
        onSelectRow={onSelectRow}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Alpha" }))
    expect(onSelectRow).toHaveBeenCalledWith({ id: "1", name: "Alpha" })
  })
})
