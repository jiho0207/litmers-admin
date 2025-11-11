"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, FolderKanban, Users, Building2, History, Settings, ClipboardList } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  AdminDashboardGuard,
  ProjectManagementGuard,
  CompanyManagementGuard,
  PeopleManagementGuard,
  SettingsGuard,
} from "@/components/auth/permission-guard"

type NavigationItem = {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  permission?: "admin" | "project" | "company" | "people" | "settings" | null
}

const navigation: NavigationItem[] = [
  { name: "Manager Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "admin" },
  { name: "Project Management", href: "/projects", icon: FolderKanban, permission: "project" },
  { name: "Personal Task Management", href: "/personal-work", icon: ClipboardList, permission: null },
  { name: "Client Management", href: "/companies", icon: Building2, permission: "company" },
  { name: "Workforce Management", href: "/people", icon: Users, permission: "people" },
  { name: "Change History", href: "/audit", icon: History, permission: null },
  { name: "Settings", href: "/settings", icon: Settings, permission: "settings" },
]

function NavigationLink({ item, isActive }: { item: NavigationItem; isActive: boolean }) {
  const linkContent = (
    <Link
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

  // No permission required - show to everyone
  if (!item.permission) {
    return linkContent
  }

  // Wrap with appropriate PermissionGuard
  switch (item.permission) {
    case "admin":
      return <AdminDashboardGuard fallback={null}>{linkContent}</AdminDashboardGuard>
    case "project":
      return <ProjectManagementGuard fallback={null}>{linkContent}</ProjectManagementGuard>
    case "company":
      return <CompanyManagementGuard fallback={null}>{linkContent}</CompanyManagementGuard>
    case "people":
      return <PeopleManagementGuard fallback={null}>{linkContent}</PeopleManagementGuard>
    case "settings":
      return <SettingsGuard fallback={null}>{linkContent}</SettingsGuard>
    default:
      return linkContent
  }
}

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <div className="flex h-full w-64 flex-col border-r border-border bg-card">
      <div className="flex h-16 items-center border-b border-border px-6">
        <h1 className="text-xl font-semibold text-foreground">Outsourcing Management System</h1>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith(item.href + "/")
          return <NavigationLink key={item.name} item={item} isActive={isActive} />
        })}
      </nav>
    </div>
  )
}
