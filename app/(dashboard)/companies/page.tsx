"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Search } from "lucide-react"
import { CompaniesTable } from "@/components/companies/companies-table"
import { CompanyDetailView } from "@/components/companies/company-detail-view"
import { CompanyFormDialog } from "@/components/companies/company-form-dialog"
import { useStore } from "@/lib/hooks/use-store"
import type { Company } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

export default function CompaniesPage() {
  const { companies, contracts, auditLogs, store } = useStore()
  const { toast } = useToast()
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  const filteredCompanies = useMemo(() => {
    if (!searchQuery) return companies

    return companies.filter((company) => {
      const nameMatch = company.name.toLowerCase().includes(searchQuery.toLowerCase())
      const contactMatch = company.contacts.some((c) => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
      return nameMatch || contactMatch
    })
  }, [companies, searchQuery])

  const handleRowClick = (company: Company) => {
    setSelectedCompany(company)
  }

  const handleUpdate = (companyId: string, updates: Partial<Company>) => {
    store.updateCompany(companyId, updates, "user")
    if (selectedCompany?.id === companyId) {
      const updated = companies.find((c) => c.id === companyId)
      if (updated) setSelectedCompany(updated)
    }
  }

  const handleDelete = (companyId: string) => {
    store.deleteCompany(companyId, "user")
  }

  const handleCreate = (companyData: Omit<Company, "id" | "createdAt" | "updatedAt">) => {
    const newCompany: Company = {
      ...companyData,
      id: `company-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    store.addCompany(newCompany, "user")
    toast({
      title: "Registration Complete",
      description: "New client has been registered.",
    })
  }

  if (selectedCompany) {
    return (
      <CompanyDetailView
        company={selectedCompany}
        contracts={contracts}
        auditLogs={auditLogs}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        onBack={() => setSelectedCompany(null)}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Client Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Total {filteredCompanies.length} clients</p>
        </div>
        <Button className="gap-2" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Client
        </Button>
      </div>

      <div className="relative w-96">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search client name or contact..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <CompaniesTable companies={filteredCompanies} contracts={contracts} onRowClick={handleRowClick} />

      <CompanyFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSubmit={handleCreate} />
    </div>
  )
}
