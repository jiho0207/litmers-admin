"use client"

import { useCallback } from "react"
import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query"

import type { Company } from "@/lib/types"

const PAGE_SIZE = 20

type ApiCompany = Omit<Company, "createdAt" | "updatedAt"> & {
  createdAt: string
  updatedAt: string
}

type CompaniesResponse = {
  items: Company[]
  nextCursor?: string | null
}

type CreateCompanyDto = Omit<Company, "id" | "createdAt" | "updatedAt">

const mapApiCompany = (company: ApiCompany): Company => ({
  ...company,
  createdAt: new Date(company.createdAt),
  updatedAt: new Date(company.updatedAt),
})

const fetchCompanies = async ({
  pageParam,
  limit = PAGE_SIZE,
  search,
}: {
  pageParam?: string
  limit?: number
  search?: string
}): Promise<CompaniesResponse> => {
  const params = new URLSearchParams()
  params.set("limit", limit.toString())
  if (pageParam) params.set("cursor", pageParam)
  if (search) params.set("search", search)

  const res = await fetch(`/api/companies?${params.toString()}`)
  if (!res.ok) {
    await parseError(res, "Failed to fetch companies")
  }

  const data = (await res.json()) as { items: ApiCompany[]; nextCursor?: string | null }
  return {
    items: (data.items ?? []).map(mapApiCompany),
    nextCursor: data.nextCursor,
  }
}

export function useCompanies(options?: { search?: string; enabled?: boolean }) {
  const queryClient = useQueryClient()
  const searchKey = options?.search ?? ""
  const enabled = options?.enabled ?? true

  const query = useInfiniteQuery({
    queryKey: ["companies", searchKey],
    queryFn: ({ pageParam }) => fetchCompanies({ pageParam, search: searchKey }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled,
  })

  const optimisticallyUpdate = useCallback(
    (updater: (previous: CompaniesResponse[] | undefined) => CompaniesResponse[] | undefined) => {
      queryClient.setQueryData<InfiniteData<CompaniesResponse>>(
        ["companies", searchKey],
        (old) => {
          if (!old) return old
          const pages = updater(old.pages)
          if (!pages) return old
          return { ...old, pages }
        },
      )
    },
    [searchKey, queryClient],
  )

  const createMutation = useMutation({
    mutationFn: async (payload: CreateCompanyDto) => {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        await parseError(res, "Failed to create company")
      }
      const data = (await res.json()) as ApiCompany
      return mapApiCompany(data)
    },
    onMutate: async (newCompany) => {
      await queryClient.cancelQueries({ queryKey: ["companies", searchKey] })
      const previous = queryClient.getQueryData<InfiniteData<CompaniesResponse>>(["companies", searchKey])
      optimisticallyUpdate((pages) => {
        if (!pages) return pages
        const firstPage = pages[0]
        if (!firstPage) return pages
        const optimisticCompany: Company = {
          id: `temp-${Date.now()}`,
          ...newCompany,
          contacts: newCompany.contacts ?? [],
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        const nextItems = [optimisticCompany, ...firstPage.items].slice(0, PAGE_SIZE)
        pages[0] = { ...firstPage, items: nextItems }
        return [...pages]
      })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["companies", searchKey], context.previous)
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["companies"] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Company> }) => {
      const res = await fetch(`/api/companies/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      })
      if (!res.ok) {
        await parseError(res, "Failed to update company")
      }
      const data = (await res.json()) as ApiCompany
      return mapApiCompany(data)
    },
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: ["companies", searchKey] })
      const previous = queryClient.getQueryData<InfiniteData<CompaniesResponse>>(["companies", searchKey])
      optimisticallyUpdate((pages) => {
        if (!pages) return pages
        return pages.map((page) => ({
          ...page,
          items: page.items.map((item) => (item.id === id ? { ...item, ...updates, updatedAt: new Date() } : item)),
        }))
      })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["companies", searchKey], context.previous)
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["companies"] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/companies/${id}`, { method: "DELETE" })
      if (!res.ok) {
        await parseError(res, "Failed to delete company")
      }
      return id
    },
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["companies", searchKey] })
      const previous = queryClient.getQueryData<InfiniteData<CompaniesResponse>>(["companies", searchKey])
      optimisticallyUpdate((pages) => {
        if (!pages) return pages
        return pages.map((page) => ({
          ...page,
          items: page.items.filter((item) => item.id !== id),
        }))
      })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["companies", searchKey], context.previous)
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["companies"] })
    },
  })

  return {
    ...query,
    companies: query.data?.pages.flatMap((page) => page.items) ?? [],
    createCompany: createMutation.mutateAsync,
    updateCompany: updateMutation.mutateAsync,
    deleteCompany: deleteMutation.mutateAsync,
    createStatus: createMutation.status,
    updateStatus: updateMutation.status,
    deleteStatus: deleteMutation.status,
  }
}

// Backwards compatibility exports
export function useCompaniesQuery(options?: { search?: string }) {
  return useCompanies({ search: options?.search })
}

export function useCreateCompany() {
  const { createCompany } = useCompanies({ enabled: false })
  return { mutateAsync: createCompany }
}

export function useUpdateCompany() {
  const { updateCompany } = useCompanies({ enabled: false })
  return { mutateAsync: updateCompany }
}

export function useDeleteCompany() {
  const { deleteCompany } = useCompanies({ enabled: false })
  return { mutateAsync: deleteCompany }
}
async function parseError(res: Response, fallback: string) {
  try {
    const body = await res.json()
    if (body && typeof body.error === "string") {
      throw new Error(body.error)
    }
  } catch {
    // ignore json parsing errors
  }
  throw new Error(fallback)
}
