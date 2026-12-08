import { createFileRoute } from "@tanstack/react-router"
import { ArrowRight, ClipboardCheck, Mail, Users } from "lucide-react"

import { Button } from "../components/ui/button.js"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "../components/ui/card.js"

export const Route = createFileRoute("/")({ component: Home })

function Home() {
  return (
    <div className="px-4 pb-6 pt-16 sm:px-6 md:pt-10 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold text-emerald-700">
              District operations
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Good morning
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Manage registered leaders and keep district mailing lists up to
              date.
            </p>
          </div>
          <Button className="self-start sm:self-auto">
            Import training export
            <ArrowRight className="size-4" />
          </Button>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="shadow-sm">
            <CardHeader>
              <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <Users className="size-5" />
              </div>
              <CardTitle>Registered adults</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">—</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Leaders in the database
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                <ClipboardCheck className="size-5" />
              </div>
              <CardTitle>Position assignments</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">—</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Active role links
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm sm:col-span-2 lg:col-span-1">
            <CardHeader>
              <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Mail className="size-5" />
              </div>
              <CardTitle>Mailing lists</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">—</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Configured distribution lists
              </p>
            </CardContent>
          </Card>
        </section>

        <Card className="mt-6 shadow-sm">
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex min-h-40 items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-sm text-muted-foreground">
              No recent imports
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
