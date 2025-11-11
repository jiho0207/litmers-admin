import { QueryClient, type DefaultOptions } from "@tanstack/react-query"

const defaultOptions: DefaultOptions = {
  queries: {
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
    refetchOnMount: false,
    refetchOnWindowFocus: true,
    retry: 2,
  },
  mutations: {
    retry: 1,
  },
}

let client: QueryClient | null = null

function createQueryClient() {
  return new QueryClient({ defaultOptions })
}

export function getQueryClient() {
  if (typeof window === "undefined") {
    return createQueryClient()
  }

  if (!client) {
    client = createQueryClient()
  }

  return client
}
