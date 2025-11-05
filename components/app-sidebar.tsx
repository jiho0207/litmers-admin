"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, FolderKanban, Users, Building2, History, Settings, ClipboardList, UserCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/hooks/use-auth"

const navigation = [
  { name: "Manager Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Project Management", href: "/projects", icon: FolderKanban },
  { name: "Personal Task Management", href: "/personal-work", icon: ClipboardList },
  { name: "Client Management", href: "/companies", icon: Building2 },
  { name: "Workforce Management", href: "/people", icon: Users },
  { name: "Change History", href: "/audit", icon: History },
  { name: "Settings", href: "/settings", icon: Settings },
]

const adminNavigation = [
  { name: "Approval Management", href: "/approvals", icon: UserCheck },
]

export function AppSidebar() {
  const pathname = usePathname()
  const { isAdmin } = useAuth()

  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-card">
      <div className="flex h-16 items-center border-b border-border px-6">
        <h1 className="text-xl font-semibold text-foreground">Outsourcing Management System</h1>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith(item.href + "/")
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          )
        })}
        
        {isAdmin && (
          <>
            <div className="my-2 border-t border-border" />
            <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">
              ADMIN
            </div>
            {adminNavigation.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(item.href + "/")
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </>
        )}
      </nav>
    </div>
  )
}
