import { createFileRoute } from "@tanstack/react-router"
import { createServerFn, useServerFn } from "@tanstack/react-start"
import { Check, Copy, Mail } from "lucide-react"
import { useMemo, useState } from "react"

import { Button } from "../components/ui/button.js"
import {
  isAdultEligibleForMailingListExport,
  normalizeEmail,
  type Recipient,
  toExportLines
} from "../lib/mailing-list-export.js"
import { createPrismaClient } from "../prisma-client.js"

type MailingListOption = {
  id: number
  name: string
}

type ExportPageData = {
  mailingLists: MailingListOption[]
}

const getExportPageData = createServerFn({ method: "GET" }).handler(
  async (): Promise<ExportPageData> => {
    const prisma = createPrismaClient()
    try {
      const mailingLists = await prisma.mailingList.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" }
      })

      return { mailingLists }
    } finally {
      await prisma.$disconnect()
    }
  }
)

type GenerateExportInput = {
  mailingListIds: number[]
}

type GenerateExportResult = {
  text: string
  count: number
}

const generateExport = createServerFn({ method: "POST" })
  .validator((input: GenerateExportInput) => input)
  .handler(async ({ data }): Promise<GenerateExportResult> => {
    const selectedIds = [...new Set(data.mailingListIds)]
    if (selectedIds.length === 0) {
      return { text: "", count: 0 }
    }

    const prisma = createPrismaClient()
    try {
      const linkedAdults = await prisma.adult.findMany({
        where: {
          emailaddress: { not: null },
          adultPositions: {
            some: {
              position: {
                mailingListPositions: {
                  some: {
                    mailing_list_id: { in: selectedIds }
                  }
                }
              }
            }
          }
        },
        select: {
          firstname: true,
          lastname: true,
          emailaddress: true,
          excludeFromMailingLists: true
        }
      })

      const recipients: Recipient[] = linkedAdults
        .filter(isAdultEligibleForMailingListExport)
        .map((adult) => ({
          firstName: adult.firstname ?? "",
          lastName: adult.lastname ?? "",
          email: normalizeEmail(adult.emailaddress ?? "")
        }))
        .filter((recipient) => recipient.email.length > 0)

      const lines = toExportLines(recipients)
      return {
        text: lines.join("\n"),
        count: lines.length
      }
    } finally {
      await prisma.$disconnect()
    }
  })

export const Route = createFileRoute("/mailing-list-export")({
  loader: () => getExportPageData(),
  component: MailingListExportPage
})

function MailingListExportPage() {
  const { mailingLists } = Route.useLoaderData() as ExportPageData
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [outputText, setOutputText] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [exportedCount, setExportedCount] = useState(0)
  const generateExportMutation = useServerFn(generateExport)

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds])

  async function handleGenerateExport() {
    if (selectedIds.length === 0) {
      setErrorMessage("Select at least one mailing list.")
      return
    }

    setIsGenerating(true)
    setErrorMessage(null)
    setCopied(false)

    try {
      const result = await generateExportMutation({
        data: { mailingListIds: selectedIds }
      })
      setOutputText(result.text)
      setExportedCount(result.count)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to generate export."
      )
    } finally {
      setIsGenerating(false)
    }
  }

  async function handleCopy() {
    if (!outputText.trim()) {
      return
    }

    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setErrorMessage("Clipboard is not available in this browser.")
      return
    }

    try {
      await navigator.clipboard.writeText(outputText)
      setCopied(true)
      setErrorMessage(null)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to copy output."
      )
    }
  }

  return (
    <div className="px-4 pb-8 pt-16 sm:px-6 md:pt-10 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-300 space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Mailing List Export
          </h1>
          <p className="text-sm text-muted-foreground">
            Select one or more mailing lists and generate recipient addresses in
            email-client format.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="space-y-3 rounded-lg border border-border p-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Mail className="size-5" />
              Mailing Lists
            </h2>
            <div className="max-h-72 space-y-1 overflow-y-auto rounded-md border border-border p-2">
              {mailingLists.map((mailingList) => (
                <label
                  key={mailingList.id}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selectedIdSet.has(mailingList.id)}
                    onChange={(event) => {
                      setSelectedIds((current) => {
                        const next = new Set(current)
                        if (event.target.checked) {
                          next.add(mailingList.id)
                        } else {
                          next.delete(mailingList.id)
                        }
                        return [...next]
                      })
                      setOutputText("")
                      setExportedCount(0)
                      setCopied(false)
                    }}
                  />
                  {mailingList.name}
                </label>
              ))}
            </div>
            <Button onClick={handleGenerateExport} disabled={isGenerating}>
              {isGenerating ? "Generating..." : "Generate export"}
            </Button>
          </div>

          <div className="space-y-3 rounded-lg border border-border p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold">Email Addresses</h2>
                <span className="text-sm text-muted-foreground">
                  {exportedCount}{" "}
                  {exportedCount === 1 ? "address" : "addresses"} exported
                </span>
              </div>
              <Button
                size="icon"
                variant="outline"
                aria-label="Copy export text"
                onClick={handleCopy}
                disabled={!outputText.trim()}
              >
                {copied ? (
                  <Check className="size-4" />
                ) : (
                  <Copy className="size-4" />
                )}
              </Button>
            </div>
            <textarea
              value={outputText}
              onChange={(event) => {
                setOutputText(event.target.value)
                setCopied(false)
                setExportedCount(
                  event.target.value
                    .split("\n")
                    .filter((line) => line.trim().length > 0).length
                )
              }}
              className="min-h-96 w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm"
              placeholder='Generated addresses will appear here, one per line as "Name" <email@example.com>'
            />
            {errorMessage ? (
              <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
                {errorMessage}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
