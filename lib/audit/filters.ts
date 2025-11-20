import { z } from "zod"

import type { AuditLogFilters } from "@/lib/audit/server"

const cursorSchema = z
  .string()
  .optional()
  .refine((value) => !value || value.length < 1024, "cursor is too long")

function parseList(params: URLSearchParams, keys: string[]) {
  for (const key of keys) {
    const values = params.getAll(key)
    if (values.length > 0) {
      return values
        .flatMap((value) => value.split(","))
        .map((value) => value.trim())
        .filter((value) => value.length > 0)
    }
  }
  return undefined
}

function normalizeDate(value?: string | null) {
  if (!value) return undefined
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return undefined
  }
  return parsed.toISOString()
}

export function parseAuditQueryParams(params: URLSearchParams): AuditLogFilters & { cursor?: string | null } {
  const limit = params.get("limit") ? Number(params.get("limit")) : undefined
  const entityId = params.get("entityId") ?? params.get("entity_id") ?? undefined
  const actions = parseList(params, ["action", "actions"])
  const entityTypes = parseList(params, ["entityType", "entityTypes"])
  const actorId = params.get("actorId") ?? undefined
  const actorName = params.get("actorName") ?? params.get("actor") ?? undefined
  const search = params.get("search") ?? undefined
  const from = normalizeDate(params.get("from"))
  const to = normalizeDate(params.get("to"))
  const cursor = cursorSchema.parse(params.get("cursor"))

  return {
    limit,
    entityId: entityId ?? undefined,
    actions,
    entityTypes,
    actorId: actorId ?? undefined,
    actorName,
    search,
    from,
    to,
    cursor,
  }
}
