"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { ContractFilters } from "@/components/contracts/contract-filters"
import { ContractsTable } from "@/components/contracts/contracts-table"
import { ContractDetailView } from "@/components/contracts/contract-detail-view"
import { ContractFormDialog } from "@/components/contracts/contract-form-dialog"
import { useStore } from "@/lib/hooks/use-store"
import { getContractStatus } from "@/lib/utils/contract-status"
import type { Contract } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

export default function ContractsPage() {
  const { contracts, companies, people, auditLogs, store, settings } = useStore()
  const { toast } = useToast()
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    contractType: "all",
    companyId: "all",
    salesOwnerId: "all",
    pmOwnerId: "all",
  })

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const handleClearFilters = () => {
    setFilters({
      search: "",
      status: "all",
      contractType: "all",
      companyId: "all",
      salesOwnerId: "all",
      pmOwnerId: "all",
    })
  }

  const filteredContracts = useMemo(() => {
    return contracts.filter((contract) => {
      if (filters.search && !contract.projectName.toLowerCase().includes(filters.search.toLowerCase())) {
        return false
      }
      if (filters.status !== "all" && getContractStatus(contract) !== filters.status) {
        return false
      }
      if (filters.contractType !== "all" && contract.contractType !== filters.contractType) {
        return false
      }
      if (filters.companyId !== "all" && contract.companyId !== filters.companyId) {
        return false
      }
      if (filters.salesOwnerId !== "all" && contract.salesOwnerId !== filters.salesOwnerId) {
        return false
      }
      if (filters.pmOwnerId !== "all" && contract.pmOwnerId !== filters.pmOwnerId) {
        return false
      }
      return true
    })
  }, [contracts, filters])

  const handleRowClick = (contract: Contract) => {
    setSelectedContract(contract)
  }

  const handleUpdate = (contractId: string, updates: Partial<Contract>) => {
    store.updateContract(contractId, updates, "user")
    if (selectedContract?.id === contractId) {
      const updated = contracts.find((c) => c.id === contractId)
      if (updated) setSelectedContract(updated)
    }
  }

  const handleCreate = (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => {
    const newContract: Contract = {
      ...contractData,
      id: `contract-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    store.addContract(newContract, "user")
    toast({
      title: "Registration Complete",
      description: "New contract has been registered.",
    })
  }

  if (selectedContract) {
    return (
      <ContractDetailView
        contract={selectedContract}
        companies={companies}
        people={people}
        auditLogs={auditLogs}
        onUpdate={handleUpdate}
        onBack={() => setSelectedContract(null)}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Contract Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Total {filteredContracts.length} contracts</p>
        </div>
        <Button className="gap-2" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          New Contract
        </Button>
      </div>

      <ContractFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        companies={companies}
        people={people}
      />

      <ContractsTable contracts={filteredContracts} companies={companies} people={people} onRowClick={handleRowClick} />

      <ContractFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        companies={companies}
        people={people}
        settings={settings}
        onSubmit={handleCreate}
      />
    </div>
  )
}
