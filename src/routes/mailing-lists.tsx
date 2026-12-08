import { createFileRoute, useRouter } from "@tanstack/react-router"
import { createServerFn, useServerFn } from "@tanstack/react-start"
import type { ColumnDef } from "@tanstack/react-table"
import { useEffect, useMemo, useState } from "react"

import { DataTable } from "../components/admin/data-table.js"
import { assertNoJoinReferences } from "../lib/referential-integrity.js"
import { createPrismaClient } from "../prisma-client.js"

type MailingListRow = {
  id: number
  name: string
  positionIds: number[]
}

type PositionOption = {
  id: number
  name: string
}

type MailingListsPageData = {
  mailingLists: MailingListRow[]
  positions: PositionOption[]
}

type UpsertMailingListInput = {
  id?: number
  name: string
  positionIds: number[]
}

const getMailingListsPageData = createServerFn({ method: "GET" }).handler(
  async (): Promise<MailingListsPageData> => {
    const prisma = createPrismaClient()
    try {
      const [mailingLists, positions] = await Promise.all([
        prisma.mailingList.findMany({
          include: {
            mailingListPositions: {
              select: {
                position_id: true
              }
            }
          },
          orderBy: { name: "asc" }
        }),
        prisma.position.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" }
        })
      ])

      return {
        mailingLists: mailingLists.map((mailingList) => ({
          id: mailingList.id,
          name: mailingList.name,
          positionIds: mailingList.mailingListPositions.map(
            (row) => row.position_id
          )
        })),
        positions
      }
    } finally {
      await prisma.$disconnect()
    }
  }
)

const createMailingList = createServerFn({ method: "POST" })
  .validator((input: UpsertMailingListInput) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        const mailingList = await tx.mailingList.create({
          data: { name: data.name.trim() }
        })
        if (data.positionIds.length > 0) {
          await tx.mailingListPosition.createMany({
            data: data.positionIds.map((positionId) => ({
              mailing_list_id: mailingList.id,
              position_id: positionId
            }))
          })
        }
      })
    } finally {
      await prisma.$disconnect()
    }
  })

const updateMailingList = createServerFn({ method: "POST" })
  .validator((input: UpsertMailingListInput) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        if (!data.id) {
          throw new Error("Mailing list ID is required for updates.")
        }
        const mailingListId = data.id

        await tx.mailingList.update({
          where: { id: mailingListId },
          data: { name: data.name.trim() }
        })

        await tx.mailingListPosition.deleteMany({
          where: { mailing_list_id: mailingListId }
        })

        if (data.positionIds.length > 0) {
          await tx.mailingListPosition.createMany({
            data: data.positionIds.map((positionId) => ({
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

const deleteMailingList = createServerFn({ method: "POST" })
  .validator((input: { id: number }) => input)
  .handler(async ({ data }) => {
    const prisma = createPrismaClient()
    try {
      await prisma.$transaction(async (tx) => {
        const mailingListPositionCount = await tx.mailingListPosition.count({
          where: { mailing_list_id: data.id }
        })
        assertNoJoinReferences("mailing list", [
          {
            joinTable: "mailing_list_positions",
            referenceCount: mailingListPositionCount
          }
        ])
        await tx.mailingList.delete({
          where: { id: data.id }
        })
      })
    } finally {
      await prisma.$disconnect()
    }
  })

const mailingListColumns: ColumnDef<MailingListRow>[] = [
  {
    accessorKey: "id",
    header: "ID"
  },
  {
    accessorKey: "name",
    header: "Name"
  },
  {
    id: "positionCount",
    header: "Positions",
    cell: ({ row }) => row.original.positionIds.length
  }
]

export const Route = createFileRoute("/mailing-lists")({
  loader: () => getMailingListsPageData(),
  component: MailingListsPage
})

function MailingListsPage() {
  const { mailingLists, positions } =
    Route.useLoaderData() as MailingListsPageData
  const [selectedMailingListId, setSelectedMailingListId] = useState<
    number | null
  >(null)
  const [isCreating, setIsCreating] = useState(false)
  const [draft, setDraft] = useState<UpsertMailingListInput>({
    name: "",
    positionIds: []
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const router = useRouter()

  const createMailingListMutation = useServerFn(createMailingList)
  const updateMailingListMutation = useServerFn(updateMailingList)
  const deleteMailingListMutation = useServerFn(deleteMailingList)

  useEffect(() => {
    if (isCreating) {
      return
    }

    if (selectedMailingListId == null) {
      setDraft({
        name: "",
        positionIds: []
      })
      return
    }

    const mailingList = mailingLists.find(
      (row) => row.id === selectedMailingListId
    )
    if (!mailingList) {
      setSelectedMailingListId(null)
      setDraft({
        name: "",
        positionIds: []
      })
      return
    }

    setDraft({
      id: mailingList.id,
      name: mailingList.name,
      positionIds: mailingList.positionIds
    })
  }, [isCreating, mailingLists, selectedMailingListId])

  const selectedPositionIds = useMemo(
    () => new Set(draft.positionIds),
    [draft.positionIds]
  )

  async function refreshData() {
    await router.invalidate()
  }

  async function handleSave() {
    if (!draft.name.trim()) {
      setErrorMessage("Mailing list name is required.")
      return
    }

    setIsSaving(true)
    setErrorMessage(null)
    try {
      if (isCreating) {
        await createMailingListMutation({ data: draft })
      } else {
        await updateMailingListMutation({ data: draft })
      }
      setIsCreating(false)
      await refreshData()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save mailing list."
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (selectedMailingListId == null) {
      return
    }

    setIsSaving(true)
    setErrorMessage(null)
    try {
      await deleteMailingListMutation({ data: { id: selectedMailingListId } })
      setSelectedMailingListId(null)
      setIsCreating(false)
      setDraft({
        name: "",
        positionIds: []
      })
      await refreshData()
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete mailing list."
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
            <h1 className="text-2xl font-bold tracking-tight">Mailing Lists</h1>
            <p className="text-sm text-muted-foreground">
              Add, edit, or delete mailing lists and manage linked positions.
            </p>
          </div>
          <button
            type="button"
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            onClick={() => {
              setIsCreating(true)
              setSelectedMailingListId(null)
              setDraft({
                name: "",
                positionIds: []
              })
              setErrorMessage(null)
            }}
          >
            Add mailing list
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <DataTable
            columns={mailingListColumns}
            rows={mailingLists}
            getRowId={(mailingList) => String(mailingList.id)}
            selectedRowId={
              selectedMailingListId == null
                ? undefined
                : String(selectedMailingListId)
            }
            onSelectRow={(mailingList) => {
              setIsCreating(false)
              setSelectedMailingListId(mailingList.id)
              setDraft({
                id: mailingList.id,
                name: mailingList.name,
                positionIds: mailingList.positionIds
              })
              setErrorMessage(null)
            }}
          />

          <div className="space-y-3 rounded-lg border border-border p-4">
            <h2 className="text-lg font-semibold">
              {isCreating ? "New Mailing List" : "Mailing List Details"}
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
              {!isCreating && selectedMailingListId != null ? (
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
