import { createFileRoute, useRouter } from "@tanstack/react-router"
import { createServerFn, useServerFn } from "@tanstack/react-start"
import type { ColumnDef } from "@tanstack/react-table"
import { useEffect, useMemo, useState } from "react"

import { DataTable } from "../components/admin/data-table.js"
import { assertNoJoinReferences } from "../lib/referential-integrity.js"
import { createPrismaClient } from "../prisma-client.js"

type PositionRow = {
  id: number
  name: string
  adultMemberIds: string[]
  mailingListIds: number[]
}

type AdultOption = {
  memberid: string
  label: string
}

type MailingListOption = {
  id: number
  name: string
}

type PositionsPageData = {
  positions: PositionRow[]
  adults: AdultOption[]
  mailingLists: MailingListOption[]
}

type UpsertPositionInput = {
  id?: number
  name: string
  adultMemberIds: string[]
  mailingListIds: number[]
}

const getPositionsPageData = createServerFn({ method: "GET" }).handler(
  async (): Promise<PositionsPageData> => {
    const prisma = createPrismaClient()
    try {
      const [positions, adults, mailingLists] = await Promise.all([
        prisma.position.findMany({
          include: {
            adultPositions: {
              select: {
                memberid: true
              }
            },
            mailingListPositions: {
              select: {
                mailing_list_id: true
              }
            }
          },
          orderBy: { name: "asc" }
        }),
        prisma.adult.findMany({
          select: {
            memberid: true,
            firstname: true,
            lastname: true
          },
          orderBy: [
            { lastname: "asc" },
            { firstname: "asc" },
            { memberid: "asc" }
          ]
        }),
        prisma.mailingList.findMany({
          select: {
            id: true,
            name: true
          },
          orderBy: { name: "asc" }
        })
      ])

      return {
        positions: positions.map((position) => ({
          id: position.id,
          name: position.name,
          adultMemberIds: position.adultPositions.map((row) => row.memberid),
          mailingListIds: position.mailingListPositions.map(
            (row) => row.mailing_list_id
          )
        })),
        adults: adults.map((adult) => ({
          memberid: adult.memberid,
          label:
            [adult.firstname, adult.lastname].filter(Boolean).join(" ") ||
            adult.memberid
        })),
        mailingLists
      }
    } finally {
      await prisma.$disconnect()
    }
  }
)

const createPosition = createServerFn({ method: "POST" })
  .validator((input: UpsertPositionInput) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        const createdPosition = await tx.position.create({
          data: { name: data.name.trim() }
        })

        if (data.adultMemberIds.length > 0) {
          await tx.adultPosition.createMany({
            data: data.adultMemberIds.map((memberid) => ({
              memberid,
              position_id: createdPosition.id
            }))
          })
        }

        if (data.mailingListIds.length > 0) {
          await tx.mailingListPosition.createMany({
            data: data.mailingListIds.map((mailingListId) => ({
              mailing_list_id: mailingListId,
              position_id: createdPosition.id
            }))
          })
        }
      })
    } finally {
      await prisma.$disconnect()
    }
  })

const updatePosition = createServerFn({ method: "POST" })
  .validator((input: UpsertPositionInput) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        if (!data.id) {
          throw new Error("Position ID is required for updates.")
        }
        const positionId = data.id

        await tx.position.update({
          where: { id: positionId },
          data: { name: data.name.trim() }
        })
        await tx.adultPosition.deleteMany({
          where: { position_id: positionId }
        })
        await tx.mailingListPosition.deleteMany({
          where: { position_id: positionId }
        })

        if (data.adultMemberIds.length > 0) {
          await tx.adultPosition.createMany({
            data: data.adultMemberIds.map((memberid) => ({
              memberid,
              position_id: positionId
            }))
          })
        }

        if (data.mailingListIds.length > 0) {
          await tx.mailingListPosition.createMany({
            data: data.mailingListIds.map((mailingListId) => ({
              mailing_list_id: mailingListId,
              position_id: positionId
            }))
          })
        }
      })
    } finally {
      await prisma.$disconnect()
    }
  })

const deletePosition = createServerFn({ method: "POST" })
  .validator((input: { id: number }) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        const [adultPositionCount, mailingListPositionCount] =
          await Promise.all([
            tx.adultPosition.count({ where: { position_id: data.id } }),
            tx.mailingListPosition.count({ where: { position_id: data.id } })
          ])

        assertNoJoinReferences("position", [
          { joinTable: "adult_positions", referenceCount: adultPositionCount },
          {
            joinTable: "mailing_list_positions",
            referenceCount: mailingListPositionCount
          }
        ])

        await tx.position.delete({
          where: { id: data.id }
        })
      })
    } finally {
      await prisma.$disconnect()
    }
  })

const positionColumns: ColumnDef<PositionRow>[] = [
  {
    accessorKey: "id",
    header: "ID"
  },
  {
    accessorKey: "name",
    header: "Name"
  },
  {
    id: "adultCount",
    header: "Adults",
    cell: ({ row }) => row.original.adultMemberIds.length
  },
  {
    id: "mailingListCount",
    header: "Mailing Lists",
    cell: ({ row }) => row.original.mailingListIds.length
  }
]

export const Route = createFileRoute("/positions")({
  loader: () => getPositionsPageData(),
  component: PositionsPage
})

function PositionsPage() {
  const { positions, adults, mailingLists } =
    Route.useLoaderData() as PositionsPageData
  const [selectedPositionId, setSelectedPositionId] = useState<number | null>(
    null
  )
  const [isCreating, setIsCreating] = useState(false)
  const [draft, setDraft] = useState<UpsertPositionInput>({
    name: "",
    adultMemberIds: [],
    mailingListIds: []
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const createPositionMutation = useServerFn(createPosition)
  const updatePositionMutation = useServerFn(updatePosition)
  const deletePositionMutation = useServerFn(deletePosition)

  useEffect(() => {
    if (isCreating) {
      return
    }

    if (selectedPositionId == null) {
      setDraft({
        name: "",
        adultMemberIds: [],
        mailingListIds: []
      })
      return
    }

    const position = positions.find((row) => row.id === selectedPositionId)
    if (!position) {
      setSelectedPositionId(null)
      setDraft({
        name: "",
        adultMemberIds: [],
        mailingListIds: []
      })
      return
    }

    setDraft({
      id: position.id,
      name: position.name,
      adultMemberIds: position.adultMemberIds,
      mailingListIds: position.mailingListIds
    })
  }, [isCreating, positions, selectedPositionId])

  const selectedAdultIds = useMemo(
    () => new Set(draft.adultMemberIds),
    [draft.adultMemberIds]
  )
  const selectedMailingListIds = useMemo(
    () => new Set(draft.mailingListIds),
    [draft.mailingListIds]
  )

  async function refreshData() {
    await router.invalidate()
  }

  async function handleSave() {
    if (!draft.name.trim()) {
      setErrorMessage("Position name is required.")
      return
    }

    setIsSaving(true)
    setErrorMessage(null)
    try {
      if (isCreating) {
        await createPositionMutation({ data: draft })
      } else {
        await updatePositionMutation({ data: draft })
      }
      setIsCreating(false)
      await refreshData()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save position."
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (selectedPositionId == null) {
      return
    }

    setIsSaving(true)
    setErrorMessage(null)
    try {
      await deletePositionMutation({ data: { id: selectedPositionId } })
      setSelectedPositionId(null)
      setIsCreating(false)
      setDraft({
        name: "",
        adultMemberIds: [],
        mailingListIds: []
      })
      await refreshData()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to delete position."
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
            <h1 className="text-2xl font-bold tracking-tight">Positions</h1>
            <p className="text-sm text-muted-foreground">
              Add, edit, or delete positions and manage related adults and
              mailing lists.
            </p>
          </div>
          <button
            type="button"
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            onClick={() => {
              setIsCreating(true)
              setSelectedPositionId(null)
              setDraft({
                name: "",
                adultMemberIds: [],
                mailingListIds: []
              })
              setErrorMessage(null)
            }}
          >
            Add position
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <DataTable
            columns={positionColumns}
            rows={positions}
            getRowId={(position) => String(position.id)}
            selectedRowId={
              selectedPositionId == null
                ? undefined
                : String(selectedPositionId)
            }
            onSelectRow={(position) => {
              setIsCreating(false)
              setSelectedPositionId(position.id)
              setDraft({
                id: position.id,
                name: position.name,
                adultMemberIds: position.adultMemberIds,
                mailingListIds: position.mailingListIds
              })
              setErrorMessage(null)
            }}
          />

          <div className="space-y-3 rounded-lg border border-border p-4">
            <h2 className="text-lg font-semibold">
              {isCreating ? "New Position" : "Position Details"}
            </h2>
            {!isCreating && draft.id != null ? (
              <p className="text-sm text-muted-foreground">ID: {draft.id}</p>
            ) : null}
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Name</span>
              <input
                type="text"
                value={draft.name}
                className="w-full rounded-md border border-border px-3 py-2"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    name: event.target.value
                  }))
                }
              />
            </label>

            <div className="space-y-2">
              <p className="text-sm font-medium">Adults</p>
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border border-border p-2">
                {adults.map((adult) => (
                  <label
                    key={adult.memberid}
                    className="flex items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selectedAdultIds.has(adult.memberid)}
                      onChange={(event) =>
                        setDraft((current) => {
                          const nextMemberIds = new Set(current.adultMemberIds)
                          if (event.target.checked) {
                            nextMemberIds.add(adult.memberid)
                          } else {
                            nextMemberIds.delete(adult.memberid)
                          }
                          return {
                            ...current,
                            adultMemberIds: [...nextMemberIds]
                          }
                        })
                      }
                    />
                    {adult.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Mailing Lists</p>
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border border-border p-2">
                {mailingLists.map((mailingList) => (
                  <label
                    key={mailingList.id}
                    className="flex items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selectedMailingListIds.has(mailingList.id)}
                      onChange={(event) =>
                        setDraft((current) => {
                          const nextMailingListIds = new Set(
                            current.mailingListIds
                          )
                          if (event.target.checked) {
                            nextMailingListIds.add(mailingList.id)
                          } else {
                            nextMailingListIds.delete(mailingList.id)
                          }
                          return {
                            ...current,
                            mailingListIds: [...nextMailingListIds]
                          }
                        })
                      }
                    />
                    {mailingList.name}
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
              {!isCreating && selectedPositionId != null ? (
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
