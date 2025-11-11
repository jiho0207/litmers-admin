"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Search } from "lucide-react"
import { CompaniesTable } from "@/components/companies/companies-table"
import { CompanyDetailView } from "@/components/companies/company-detail-view"
import { CompanyFormDialog } from "@/components/companies/company-form-dialog"
import { useCompanies } from "@/lib/hooks/api/use-companies"
import { useContractsQuery } from "@/lib/hooks/api/use-contracts"
import { useStore } from "@/lib/hooks/use-store"
import type { Company } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"
import { useDebounce } from "@/hooks/use-debounce"

export default function CompaniesPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearch = useDebounce(searchQuery, 300)

  const {
    companies,
    isPending,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    createCompany,
    updateCompany,
    deleteCompany,
  } = useCompanies({ search: debouncedSearch })

  const { data: contracts = [] } = useContractsQuery()
  const { auditLogs } = useStore()
  const { toast } = useToast()
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const handleRowClick = (company: Company) => {
    setSelectedCompany(company)
  }

  const handleUpdate = async (companyId: string, updates: Partial<Company>) => {
    try {
      const updatedCompany = await updateCompany({ id: companyId, updates })
      if (updatedCompany && selectedCompany?.id === companyId) {
        setSelectedCompany(updatedCompany)
      }
      toast({
        title: "Update Complete",
        description: "Client information has been updated.",
      })
      return updatedCompany
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update client.",
        variant: "destructive",
      })
      throw error
    }
  }

  const handleDelete = async (companyId: string) => {
    try {
      await deleteCompany(companyId)
      if (selectedCompany?.id === companyId) {
        setSelectedCompany(null)
      }
      toast({
        title: "Delete Complete",
        description: "Client has been deleted.",
      })
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "Failed to delete client.",
        variant: "destructive",
      })
    }
  }

  if (isPending) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading companies...</p>
      </div>
    )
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
          <p className="text-sm text-muted-foreground mt-1">Total {companies.length} clients</p>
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

      <CompaniesTable companies={companies} contracts={contracts} onRowClick={handleRowClick} />

      {hasNextPage && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage ? "Loading..." : "Load More"}
          </Button>
        </div>
      )}

      <CompanyFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        existingNames={companies.map((company) => company.name)}
      />
    </div>
  )
}
