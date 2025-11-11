import type { UseQueryOptions } from "@tanstack/react-query"

import type { Contract } from "@/lib/types"
import { entityKeys, useEntityMutation, useEntityQuery } from "@/lib/react-query/hooks"
import { createContract, deleteContract, fetchContracts, updateContract } from "@/lib/supabase/repositories"

export function useContractsQuery(options?: UseQueryOptions<Contract[]>) {
  return useEntityQuery(entityKeys.contracts.all, fetchContracts, options)
}

export function useCreateContract() {
  return useEntityMutation([entityKeys.contracts.all], (contract: Contract) => createContract(contract))
}

export function useUpdateContract() {
  return useEntityMutation(
    [entityKeys.contracts.all],
    ({ id, updates }: { id: string; updates: Partial<Contract> }) => updateContract(id, updates),
  )
}

export function useDeleteContract() {
  return useEntityMutation([entityKeys.contracts.all], (id: string) => deleteContract(id))
}
