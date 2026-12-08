import { createFileRoute, useRouter } from "@tanstack/react-router"
import { createServerFn, useServerFn } from "@tanstack/react-start"
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table"
import { useEffect, useMemo, useState } from "react"

import { DataTable } from "../components/admin/data-table.js"
import {
  type AdultNullableField,
  type AdultRow,
  adultNullableFields,
  createEmptyAdult,
  toNullableText
} from "../lib/admin-models.js"
import { assertNoJoinReferences } from "../lib/referential-integrity.js"
import { createPrismaClient } from "../prisma-client.js"

type PositionOption = {
  id: number
  name: string
}

type AdultsPageData = {
  adults: AdultRow[]
  positions: PositionOption[]
}

const getAdultsPageData = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdultsPageData> => {
    const prisma = createPrismaClient()
    try {
      const [adults, positions] = await Promise.all([
        prisma.adult.findMany({
          include: {
            adultPositions: {
              select: {
                position_id: true
              }
            }
          },
          orderBy: [
            { lastname: "asc" },
            { firstname: "asc" },
            { memberid: "asc" }
          ]
        }),
        prisma.position.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" }
        })
      ])

      return {
        adults: adults.map((adult) => ({
          memberid: adult.memberid,
          excludeFromMailingLists: adult.excludeFromMailingLists,
          district: adult.district,
          unittype: adult.unittype,
          unitnumber: adult.unitnumber,
          genderaccepted: adult.genderaccepted,
          chartedorganization: adult.chartedorganization,
          firstname: adult.firstname,
          middlename: adult.middlename,
          lastname: adult.lastname,
          isyptcurrent2: adult.isyptcurrent2,
          yptexpirationdatec: adult.yptexpirationdatec,
          y01coursecode: adult.y01coursecode,
          y01completiondatec: adult.y01completiondatec,
          y01expirationdatec: adult.y01expirationdatec,
          streetaddress: adult.streetaddress,
          city: adult.city,
          statecode: adult.statecode,
          zip: adult.zip,
          emailaddress: adult.emailaddress,
          phonenumber: adult.phonenumber,
          registrationdatec: adult.registrationdatec,
          cregistrationexpirydate: adult.cregistrationexpirydate,
          stronlinecourses: adult.stronlinecourses,
          positionIds: adult.adultPositions.map((row) => row.position_id)
        })),
        positions
      }
    } finally {
      await prisma.$disconnect()
    }
  }
)

type UpsertAdultInput = AdultRow

const createAdult = createServerFn({ method: "POST" })
  .validator((input: UpsertAdultInput) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        const { positionIds, ...adult } = data
        await tx.adult.create({ data: adult })
        if (positionIds.length > 0) {
          await tx.adultPosition.createMany({
            data: positionIds.map((positionId) => ({
              memberid: adult.memberid,
              position_id: positionId
            }))
          })
        }
      })
    } finally {
      await prisma.$disconnect()
    }
  })

const updateAdult = createServerFn({ method: "POST" })
  .validator((input: UpsertAdultInput) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        const { positionIds, ...adult } = data
        await tx.adult.update({
          where: { memberid: adult.memberid },
          data: adult
        })
        await tx.adultPosition.deleteMany({
          where: { memberid: adult.memberid }
        })
        if (positionIds.length > 0) {
          await tx.adultPosition.createMany({
            data: positionIds.map((positionId) => ({
              memberid: adult.memberid,
              position_id: positionId
            }))
          })
        }
      })
    } finally {
      await prisma.$disconnect()
    }
  })

const deleteAdult = createServerFn({ method: "POST" })
  .validator((input: { memberid: string }) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        const adultPositionCount = await tx.adultPosition.count({
          where: { memberid: data.memberid }
        })
        assertNoJoinReferences("adult", [
          { joinTable: "adult_positions", referenceCount: adultPositionCount }
        ])
        await tx.adult.delete({
          where: { memberid: data.memberid }
        })
      })
    } finally {
      await prisma.$disconnect()
    }
  })

const adultColumnHelper = createColumnHelper<AdultRow>()
const adultsColumns: ColumnDef<AdultRow>[] = [
  adultColumnHelper.accessor((row) => row.memberid, {
    id: "memberid",
    header: "Member ID"
  }),
  adultColumnHelper.display({
    id: "name",
    header: "Name",
    cell: ({ row }) =>
      [row.original.firstname, row.original.lastname].filter(Boolean).join(" ")
  }),
  adultColumnHelper.accessor((row) => row.emailaddress, {
    id: "emailaddress",
    header: "Email",
    cell: ({ getValue }) => getValue() ?? "—"
  }),
  adultColumnHelper.accessor((row) => row.district, {
    id: "district",
    header: "District",
    cell: ({ getValue }) => getValue() ?? "—"
  }),
  adultColumnHelper.accessor((row) => row.excludeFromMailingLists, {
    id: "excludeFromMailingLists",
    header: "Exclude",
    cell: ({ getValue }) => (getValue() ? "Yes" : "No")
  })
]

const adultFieldLabels: Record<AdultNullableField, string> = {
  district: "District",
  unittype: "Unit Type",
  unitnumber: "Unit Number",
  genderaccepted: "Gender",
  chartedorganization: "Chartered Organization",
  firstname: "First Name",
  middlename: "Middle Name",
  lastname: "Last Name",
  isyptcurrent2: "YPT Current",
  yptexpirationdatec: "YPT Expiration",
  y01coursecode: "Y01 Course Code",
  y01completiondatec: "Y01 Completion Date",
  y01expirationdatec: "Y01 Expiration Date",
  streetaddress: "Street Address",
  city: "City",
  statecode: "State",
  zip: "ZIP",
  emailaddress: "Email",
  phonenumber: "Phone Number",
  registrationdatec: "Registration Date",
  cregistrationexpirydate: "Registration Expiration",
  stronlinecourses: "Online Courses"
}

export const Route = createFileRoute("/adults")({
  loader: () => getAdultsPageData(),
  component: AdultsPage
})

function AdultsPage() {
  const { adults, positions } = Route.useLoaderData() as AdultsPageData
  const [selectedAdultId, setSelectedAdultId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [draft, setDraft] = useState<AdultRow>(createEmptyAdult())
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const createAdultMutation = useServerFn(createAdult)
  const updateAdultMutation = useServerFn(updateAdult)
  const deleteAdultMutation = useServerFn(deleteAdult)

  useEffect(() => {
    if (isCreating) {
      return
    }

    if (!selectedAdultId) {
      setDraft(createEmptyAdult())
      return
    }

    const adult = adults.find((row) => row.memberid === selectedAdultId)
    if (!adult) {
      setSelectedAdultId(null)
      setDraft(createEmptyAdult())
      return
    }

    setDraft(adult)
  }, [adults, isCreating, selectedAdultId])

  const selectedPositionIds = useMemo(
    () => new Set(draft.positionIds),
    [draft.positionIds]
  )

  async function refreshData() {
    await router.invalidate()
  }

  async function handleSave() {
    if (!draft.memberid.trim()) {
      setErrorMessage("Member ID is required.")
      return
    }

    setErrorMessage(null)
    setIsSaving(true)

    try {
      if (isCreating) {
        await createAdultMutation({ data: draft })
      } else {
        await updateAdultMutation({ data: draft })
      }

      setSelectedAdultId(draft.memberid)
      setIsCreating(false)
      await refreshData()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save adult record."
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!selectedAdultId) {
      return
    }

    setErrorMessage(null)
    setIsSaving(true)

    try {
      await deleteAdultMutation({ data: { memberid: selectedAdultId } })
      setSelectedAdultId(null)
      setIsCreating(false)
      setDraft(createEmptyAdult())
      await refreshData()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to delete adult."
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="px-4 pb-8 pt-16 sm:px-6 md:pt-10 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-300 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Adults</h1>
            <p className="text-sm text-muted-foreground">
              Add, edit, or delete adult records and manage position
              assignments.
            </p>
          </div>
          <button
            type="button"
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            onClick={() => {
              setIsCreating(true)
              setSelectedAdultId(null)
              setDraft(createEmptyAdult())
              setErrorMessage(null)
            }}
          >
            Add adult
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <DataTable
            columns={adultsColumns}
            rows={adults}
            getRowId={(adult) => adult.memberid}
            selectedRowId={selectedAdultId ?? undefined}
            onSelectRow={(adult) => {
              setIsCreating(false)
              setSelectedAdultId(adult.memberid)
              setDraft(adult)
              setErrorMessage(null)
            }}
          />

          <div className="space-y-3 rounded-lg border border-border p-4">
            <h2 className="text-lg font-semibold">
              {isCreating ? "New Adult" : "Adult Details"}
            </h2>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Member ID</span>
              <input
                type="text"
                value={draft.memberid}
                disabled={!isCreating}
                className="w-full rounded-md border border-border px-3 py-2 disabled:bg-muted"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    memberid: event.target.value
                  }))
                }
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={draft.excludeFromMailingLists}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    excludeFromMailingLists: event.target.checked
                  }))
                }
              />
              Exclude from mailing list exports
            </label>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {adultNullableFields.map((fieldName) => (
                <label key={fieldName} className="block text-sm">
                  <span className="mb-1 block font-medium">
                    {adultFieldLabels[fieldName]}
                  </span>
                  <input
                    type="text"
                    value={draft[fieldName] ?? ""}
                    className="w-full rounded-md border border-border px-3 py-2"
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [fieldName]: toNullableText(event.target.value)
                      }))
                    }
                  />
                </label>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Positions</p>
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border border-border p-2">
                {positions.map((position) => (
                  <label
                    key={position.id}
                    className="flex items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPositionIds.has(position.id)}
                      onChange={(event) =>
                        setDraft((current) => {
                          const nextPositionIds = new Set(current.positionIds)
                          if (event.target.checked) {
                            nextPositionIds.add(position.id)
                          } else {
                            nextPositionIds.delete(position.id)
                          }
                          return {
                            ...current,
                            positionIds: [...nextPositionIds]
                          }
                        })
                      }
                    />
                    {position.name}
                  </label>
                ))}
              </div>
            </div>

            {errorMessage ? (
              <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                {errorMessage}
              </p>
            ) : null}

            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                disabled={isSaving}
                onClick={handleSave}
              >
                {isSaving ? "Saving..." : "Save"}
              </button>
              {!isCreating && selectedAdultId ? (
                <button
                  type="button"
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                  disabled={isSaving}
                  onClick={handleDelete}
                >
                  Delete
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
