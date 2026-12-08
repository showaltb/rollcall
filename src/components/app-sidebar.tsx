import {
  BarChart3,
  ChevronLeft,
  ClipboardCheck,
  LayoutDashboard,
  Mail,
  Menu,
  Users,
  X
} from "lucide-react"
import { useEffect, useState } from "react"

import { cn } from "../lib/utils.js"
import { Button } from "./ui/button.js"

const navigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard, active: true },
  { label: "Mailing list export", href: "/mailing-list-export", icon: Mail },
  { label: "Reports", href: "/reports", icon: BarChart3 }
]

const dataManagementNavigation = [
  { label: "Adults", href: "/adults", icon: Users },
  { label: "Positions", href: "/positions", icon: ClipboardCheck },
  { label: "Mailing lists", href: "/mailing-lists", icon: Mail }
]

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--sidebar-width",
      collapsed ? "4rem" : "16rem"
    )
  }, [collapsed])

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        className="fixed left-4 top-4 z-40 md:hidden"
        aria-label="Open navigation"
        onClick={() => setMobileOpen(true)}
      >
        <Menu className="size-5" />
      </Button>

      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-all duration-200",
          "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "md:translate-x-0",
          collapsed && "md:w-16"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-sidebar-border",
            collapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          {!collapsed ? (
            <a
              href="/"
              className="flex items-center gap-2 font-bold text-foreground no-underline"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-sm text-white">
                R
              </span>
              <span>Rollcall</span>
            </a>
          ) : (
            <span className="hidden size-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white md:flex">
              R
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "hidden md:inline-flex",
              collapsed &&
                "absolute -right-3 top-20 rounded-full border border-border bg-background shadow-sm"
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((value) => !value)}
          >
            <ChevronLeft
              className={cn(
                "size-4 transition-transform",
                collapsed && "rotate-180"
              )}
            />
          </Button>
        </div>

        <nav className="flex-1 space-y-1 p-2" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <a
                key={item.label}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground no-underline hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  collapsed && "md:justify-center md:px-0"
                )}
              >
                <Icon className="size-5 shrink-0" />
                <span className={cn(collapsed && "md:hidden")}>
                  {item.label}
                </span>
              </a>
            )
          })}

          <div className={cn("px-3 pt-3", collapsed && "md:px-0")}>
            <p
              className={cn(
                "text-xs font-semibold uppercase tracking-wide text-muted-foreground",
                collapsed && "md:hidden"
              )}
            >
              Data Management
            </p>
          </div>

          {dataManagementNavigation.map((item) => {
            const Icon = item.icon
            return (
              <a
                key={item.label}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground no-underline hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  collapsed && "md:justify-center md:px-0"
                )}
              >
                <Icon className="size-5 shrink-0" />
                <span className={cn(collapsed && "md:hidden")}>
                  {item.label}
                </span>
              </a>
            )
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <div
            className={cn(
              "flex items-center gap-3",
              collapsed && "md:justify-center"
            )}
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
              RC
            </span>
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">District admin</p>
                <p className="truncate text-xs text-muted-foreground">
                  Administrator
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </aside>
    </>
  )
}
