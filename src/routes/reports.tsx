import { createFileRoute } from "@tanstack/react-router"
import { createServerFn } from "@tanstack/react-start"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable } from "../components/admin/data-table.js"
import {
  createExcludedAdultReportRows,
  type ExcludedAdultReportRow
} from "../lib/excluded-adults-report.js"
import { createPrismaClient } from "../prisma-client.js"

type ReportsPageData = {
  excludedAdults: ExcludedAdultReportRow[]
}

const getReportsPageData = createServerFn({ method: "GET" }).handler(
  async (): Promise<ReportsPageData> => {
    const prisma = createPrismaClient()
    try {
      const excludedAdults = await prisma.adult.findMany({
        where: { excludeFromMailingLists: true },
        select: {
          memberid: true,
          firstname: true,
          lastname: true,
          emailaddress: true
        },
        orderBy: [
          { lastname: "asc" },
          { firstname: "asc" },
          { memberid: "asc" }
        ]
      })

      return {
        excludedAdults: createExcludedAdultReportRows(excludedAdults)
      }
    } finally {
      await prisma.$disconnect()
    }
  }
)

const excludedAdultColumns: ColumnDef<ExcludedAdultReportRow>[] = [
  {
    accessorKey: "memberid",
    header: "Member ID"
  },
  {
    accessorKey: "name",
    header: "Name"
  },
  {
    accessorKey: "email",
    header: "Email",
    cell: ({ getValue }) => getValue<string>() || "—"
  }
]

export const Route = createFileRoute("/reports")({
  loader: () => getReportsPageData(),
  component: ReportsPage
})

function ReportsPage() {
  const { excludedAdults } = Route.useLoaderData() as ReportsPageData

  return (
    <div className="px-4 pb-8 pt-16 sm:px-6 md:pt-10 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-300 space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground">
            Adults excluded from all mailing list exports.
          </p>
        </div>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Excluded from Mailing Lists
            </h2>
            <span className="text-sm text-muted-foreground">
              {excludedAdults.length}{" "}
              {excludedAdults.length === 1 ? "adult" : "adults"}
            </span>
          </div>

          <DataTable
            columns={excludedAdultColumns}
            rows={excludedAdults}
            getRowId={(adult) => adult.memberid}
          />
        </section>
      </div>
    </div>
  )
}
