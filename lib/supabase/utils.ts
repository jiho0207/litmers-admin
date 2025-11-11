import type { SupabaseClient, PostgrestError } from "@supabase/supabase-js"

import type { Database } from "./types.gen"

type Tables = Database["public"]["Tables"]
export type TableName = keyof Tables
export type TableRow<T extends TableName> = Tables[T]["Row"]
export type TableInsert<T extends TableName> = Tables[T]["Insert"]
export type TableUpdate<T extends TableName> = Tables[T]["Update"]

async function executeWithRetry<T>(operation: () => Promise<T>, attempts = 3, delayMs = 250): Promise<T> {
  let lastError: unknown

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation()
    } catch (error) {
      if ((error as { isPostgrestError?: boolean })?.isPostgrestError) {
        throw error
      }

      lastError = error
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * attempt))
      }
    }
  }

  throw lastError
}

function handlePostgrestResponse<T>(data: T | null, error: PostgrestError | null, context: string) {
  if (error) {
    const extended = new Error(`[Supabase] ${context}: ${error.message}`)
    ;(extended as Error & { cause?: unknown }).cause = error
    Object.defineProperty(extended, "isPostgrestError", {
      value: true,
      enumerable: false,
    })
    throw extended
  }

  return data
}

export async function fetchAll<T extends TableName>(
  client: SupabaseClient<Database>,
  table: T,
  orderColumn?: keyof TableRow<T>,
  ascending = false,
) {
  const column = (orderColumn ?? ("updated_at" as keyof TableRow<T>)) as string

  return executeWithRetry(async () => {
    const { data, error } = await client.from(table).select("*").order(column, { ascending })
    return handlePostgrestResponse<TableRow<T>[]>(data, error, `${String(table)}.select`)
  })
}

export async function fetchById<T extends TableName>(
  client: SupabaseClient<Database>,
  table: T,
  id: string,
) {
  return executeWithRetry(async () => {
    const { data, error } = await client.from(table).select("*").eq("id", id).single()
    return handlePostgrestResponse<TableRow<T>>(data, error, `${String(table)}.single`)
  })
}

export async function upsertRow<T extends TableName>(
  client: SupabaseClient<Database>,
  table: T,
  payload: TableInsert<T> | TableUpdate<T>,
) {
  return executeWithRetry(async () => {
    const { data, error } = await client.from(table).upsert(payload).select().single()
    return handlePostgrestResponse<TableRow<T>>(data, error, `${String(table)}.upsert`)
  })
}

export async function deleteById<T extends TableName>(
  client: SupabaseClient<Database>,
  table: T,
  id: string,
) {
  return executeWithRetry(async () => {
    const { error } = await client.from(table).delete().eq("id", id)
    handlePostgrestResponse<null>(null, error, `${String(table)}.delete`)
  })
}

export async function safeQuery<T>(query: Promise<{ data: T; error: PostgrestError | null }>, context: string) {
  return executeWithRetry(async () => {
    const { data, error } = await query
    return handlePostgrestResponse<T>(data, error, context)
  })
}
