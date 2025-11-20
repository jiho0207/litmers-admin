import type { UseQueryOptions } from "@tanstack/react-query"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { Contract, Milestone } from "@/lib/types"
import { entityKeys } from "@/lib/react-query/hooks"
import { PROJECTS_QUERY_KEY } from "./use-projects"

async function fetchContracts(projectId?: string): Promise<Contract[]> {
  const url = projectId ? `/api/contracts?projectId=${projectId}` : "/api/contracts"
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Failed to fetch contracts" }))
    throw new Error(error.error || "Failed to fetch contracts")
  }
  const data = await res.json()
  // Convert date strings to Date objects
  return data.map((contract: any) => ({
    ...contract,
    contractAmount: contract.contractAmount ?? contract.amount,
    amount: contract.contractAmount ?? contract.amount,
    startDate: contract.startDate ? new Date(contract.startDate) : undefined,
    endDate: contract.endDate ? new Date(contract.endDate) : undefined,
    actualEndDate: contract.actualEndDate ? new Date(contract.actualEndDate) : undefined,
    milestones:
      contract.milestones?.map((m: any) => ({
        ...m,
        dueDate: m.dueDate ? new Date(m.dueDate) : undefined,
        paidDate: m.paidDate ? new Date(m.paidDate) : undefined,
      })) || [],
    createdAt: new Date(contract.createdAt),
    updatedAt: new Date(contract.updatedAt),
  }))
}

async function createContract(contract: Omit<Contract, "id" | "createdAt" | "updatedAt">): Promise<Contract> {
  const payload = {
    projectId: contract.projectId,
    companyId: contract.companyId,
    salesOwnerId: contract.salesOwnerId,
    contractType: contract.contractType,
    developmentType: contract.developmentType,
    contractAmount: contract.contractAmount ?? contract.amount,
    startDate: contract.startDate?.toISOString().split("T")[0],
    endDate: contract.endDate?.toISOString().split("T")[0],
    actualEndDate: contract.actualEndDate?.toISOString().split("T")[0],
    notes: contract.notes,
    srsFileUrl: contract.srsFileUrl,
    quotationFileUrl: contract.quotationFileUrl ?? contract.estimateFileUrl,
    serviceContractFileUrl: contract.serviceContractFileUrl,
    milestones: contract.milestones?.map((m) => ({
      ...m,
      dueDate: m.dueDate?.toISOString().split("T")[0],
      paidDate: m.paidDate?.toISOString().split("T")[0],
    })),
  }
  const res = await fetch("/api/contracts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Failed to create contract" }))
    throw new Error(error.error || "Failed to create contract")
  }
  const data = await res.json()
  return {
    ...data,
    contractAmount: data.contractAmount ?? data.amount,
    amount: data.contractAmount ?? data.amount,
    startDate: data.startDate ? new Date(data.startDate) : undefined,
    endDate: data.endDate ? new Date(data.endDate) : undefined,
    actualEndDate: data.actualEndDate ? new Date(data.actualEndDate) : undefined,
    milestones:
      data.milestones?.map((m: any) => ({
        ...m,
        dueDate: m.dueDate ? new Date(m.dueDate) : undefined,
        paidDate: m.paidDate ? new Date(m.paidDate) : undefined,
      })) || [],
    createdAt: new Date(data.createdAt),
    updatedAt: new Date(data.updatedAt),
  }
}

async function updateContract(id: string, updates: Partial<Contract>): Promise<Contract> {
  const payload: any = { ...updates }
  
  // Convert Date objects to YYYY-MM-DD strings
  if (payload.startDate) payload.startDate = payload.startDate instanceof Date ? payload.startDate.toISOString().split("T")[0] : payload.startDate
  if (payload.endDate) payload.endDate = payload.endDate instanceof Date ? payload.endDate.toISOString().split("T")[0] : payload.endDate
  if (payload.actualEndDate) payload.actualEndDate = payload.actualEndDate instanceof Date ? payload.actualEndDate.toISOString().split("T")[0] : payload.actualEndDate
  
  // Handle empty strings for optional fields
  if (payload.srsFileUrl === "") payload.srsFileUrl = undefined
  if (payload.quotationFileUrl === "") payload.quotationFileUrl = undefined
  if (payload.estimateFileUrl) {
    payload.quotationFileUrl = payload.estimateFileUrl
    delete payload.estimateFileUrl
  }
  if (payload.serviceContractFileUrl === "") payload.serviceContractFileUrl = undefined
  
  // Convert milestones dates to strings
  if (payload.milestones) {
    payload.milestones = payload.milestones.map((m: Milestone) => ({
      ...m,
      dueDate: m.dueDate ? (m.dueDate instanceof Date ? m.dueDate.toISOString().split("T")[0] : m.dueDate) : undefined,
      paidDate: m.paidDate ? (m.paidDate instanceof Date ? m.paidDate.toISOString().split("T")[0] : m.paidDate) : undefined,
    }))
  }
  
  const res = await fetch(`/api/contracts/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      projectId: payload.projectId,
      companyId: payload.companyId,
      salesOwnerId: payload.salesOwnerId,
      contractType: payload.contractType,
      developmentType: payload.developmentType,
      contractAmount: payload.contractAmount ?? payload.amount,
      startDate: payload.startDate,
      endDate: payload.endDate,
      actualEndDate: payload.actualEndDate,
      notes: payload.notes,
      srsFileUrl: payload.srsFileUrl,
      quotationFileUrl: payload.quotationFileUrl,
      serviceContractFileUrl: payload.serviceContractFileUrl,
      milestones: payload.milestones,
    }),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Failed to update contract" }))
    throw new Error(error.error || "Failed to update contract")
  }
  const data = await res.json()
  return {
    ...data,
    startDate: data.startDate ? new Date(data.startDate) : undefined,
    endDate: data.endDate ? new Date(data.endDate) : undefined,
    actualEndDate: data.actualEndDate ? new Date(data.actualEndDate) : undefined,
    milestones: data.milestones?.map((m: any) => ({
      ...m,
      dueDate: m.dueDate ? new Date(m.dueDate) : undefined,
      paidDate: m.paidDate ? new Date(m.paidDate) : undefined,
    })) || [],
    createdAt: new Date(data.createdAt),
    updatedAt: new Date(data.updatedAt),
  }
}

async function deleteContract(id: string): Promise<void> {
  const res = await fetch(`/api/contracts/${id}`, {
    method: "DELETE",
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Failed to delete contract" }))
    throw new Error(error.error || "Failed to delete contract")
  }
}

export function useContractsQuery(options?: UseQueryOptions<Contract[]> & { projectId?: string }) {
  const queryClient = useQueryClient()
  const projectId = options?.projectId

  return useQuery({
    queryKey: projectId ? [entityKeys.contracts.all, projectId] : [entityKeys.contracts.all],
    queryFn: () => fetchContracts(projectId),
    ...options,
  })
}

export function useCreateContract() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (contract: Omit<Contract, "id" | "createdAt" | "updatedAt">) => createContract(contract),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [entityKeys.contracts.all] })
      queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY })
    },
  })
}

export function useUpdateContract() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Contract> }) => updateContract(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [entityKeys.contracts.all] })
      queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY })
    },
  })
}

export function useDeleteContract() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteContract(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [entityKeys.contracts.all] })
      queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY })
    },
  })
}
