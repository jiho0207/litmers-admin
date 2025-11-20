import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
  type UseQueryOptions,
} from "@tanstack/react-query"

type QueryKeyFactory = (...args: Array<string | number>) => readonly unknown[]

export const entityKeys = {
  companies: {
    all: ["companies"] as const,
    detail: (id: string) => ["companies", "detail", id] as const,
  },
  people: {
    all: ["people"] as const,
    detail: (id: string) => ["people", "detail", id] as const,
  },
  contracts: {
    all: ["contracts"] as const,
    detail: (id: string) => ["contracts", "detail", id] as const,
  },
  projects: {
    all: ["projects"] as const,
    detail: (id: string) => ["projects", "detail", id] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    kpis: ["dashboard", "kpis"] as const,
  },
} satisfies Record<string, { all: readonly unknown[] } & Partial<{ detail: QueryKeyFactory }>>

export function useEntityQuery<TQueryFnData, TError = Error, TData = TQueryFnData>(
  queryKey: readonly unknown[],
  queryFn: () => Promise<TQueryFnData>,
  options?: Omit<UseQueryOptions<TQueryFnData, TError, TData>, "queryKey" | "queryFn">,
) {
  return useQuery({
    queryKey,
    queryFn,
    ...options,
  })
}

export function useEntityMutation<TData, TVariables, TError = Error>(
  invalidateKeys: readonly unknown[][],
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: Omit<UseMutationOptions<TData, TError, TVariables>, "mutationFn">,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: async (data, variables, context) => {
      // Invalidate all specified query keys
      for (const key of invalidateKeys) {
        await queryClient.invalidateQueries({ queryKey: key, refetchType: "active" })
      }
      if (options?.onSuccess) {
        await options.onSuccess(data, variables, context)
      }
    },
    ...options,
  })
}
