"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { ContractFilters } from "@/components/contracts/contract-filters"
import { ContractsTable } from "@/components/contracts/contracts-table"
import { ContractDetailView } from "@/components/contracts/contract-detail-view"
import { ContractFormDialog, type ContractFormValues } from "@/components/contracts/contract-form-dialog"
import { useContractsQuery, useCreateContract, useUpdateContract } from "@/lib/hooks/api/use-contracts"
import { useCompanies } from "@/lib/hooks/api/use-companies"
import { usePeopleQuery } from "@/lib/hooks/api/use-people"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { useStore } from "@/lib/hooks/use-store"
import { getContractStatus } from "@/lib/utils/contract-status"
import type { Contract } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

export default function ContractsPage() {
  const { data: contracts = [], isLoading: contractsLoading } = useContractsQuery()
  const { companies } = useCompanies()
  const { data: people = [] } = usePeopleQuery()
  const { settings } = useSettings()
  const { auditLogs } = useStore() // TODO: Create useAuditLogsQuery hook
  const createContract = useCreateContract()
  const updateContract = useUpdateContract()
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

  const handleUpdate = async (contractId: string, updates: Partial<Contract>) => {
    try {
      await updateContract.mutateAsync({ id: contractId, updates })
      if (selectedContract?.id === contractId) {
        const updated = contracts.find((c) => c.id === contractId)
        if (updated) setSelectedContract(updated)
      }
      toast({
        title: "Update Complete",
        description: "Contract information has been updated.",
      })
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update contract.",
        variant: "destructive",
      })
    }
  }

  const normalizeDateInput = (value?: string) => (value ? new Date(value) : undefined)

  const contractFormValuesToContract = (values: ContractFormValues): Contract => ({
    id: crypto.randomUUID(),
    projectId: values.projectId,
    projectName: values.projectName ?? "",
    companyId: values.companyId,
    salesOwnerId: values.salesOwnerId,
    pmOwnerId: undefined,
    contractType: values.contractType,
    projectTypes: [],
    devModes: values.developmentType ? [values.developmentType] : [],
    amount: values.contractAmount,
    startDate: normalizeDateInput(values.startDate),
    expectedEndDate: normalizeDateInput(values.endDate),
    notes: values.notes,
    srsFileUrl: values.srsFileUrl,
    estimateFileUrl: values.quotationFileUrl,
    serviceContractFileUrl: values.serviceContractFileUrl,
    milestones: (values.milestones ?? []).map((milestone) => ({
      id: milestone.id ?? crypto.randomUUID(),
      contractId: "",
      kind: milestone.kind,
      amount: milestone.amount,
      dueDate: normalizeDateInput(milestone.dueDate),
      paid: milestone.paid,
      paidDate: normalizeDateInput(milestone.paidDate),
      memo: milestone.memo,
    })),
    createdAt: new Date(),
    updatedAt: new Date(),
  })

  const handleCreate = async (formValues: ContractFormValues) => {
    try {
      const newContract = contractFormValuesToContract(formValues)
      await createContract.mutateAsync(newContract)
      toast({
        title: "Registration Complete",
        description: "New contract has been registered.",
      })
      setDialogOpen(false)
    } catch (error) {
      toast({
        title: "Registration Failed",
        description: error instanceof Error ? error.message : "Failed to register contract.",
        variant: "destructive",
      })
    }
  }

  if (contractsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading contracts...</p>
      </div>
    )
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
        people={people.map((person) => ({ id: person.id, name: person.name, role: person.role }))}
        onSubmit={handleCreate}
      />
    </div>
  )
}
