import type { SupabaseServerClient } from "@/lib/supabase/server"
import type { Database } from "@/lib/supabase/types.gen"
import type { AuditLog, AuditDiff } from "@/lib/types"

type AuditLogRow = Database["public"]["Tables"]["audit_logs"]["Row"]

export interface AuditLogFilters {
  entityId?: string
  entityTypes?: string[]
  actions?: string[]
  actorId?: string
  actorName?: string
  search?: string
  from?: string
  to?: string
  limit?: number
}

export interface AuditLogQueryResult {
  items: AuditLogResponse[]
  nextCursor?: string
}

export interface AuditLogResponse extends AuditLog {
  oldValues?: Record<string, unknown> | null
  newValues?: Record<string, unknown> | null
  ipAddress?: string | null
  userAgent?: string | null
  sessionId?: string | null
}

export function encodeCursor(row: AuditLogRow) {
  const payload = JSON.stringify({ performedAt: row.performed_at, id: row.id })
  return Buffer.from(payload).toString("base64url")
}

export function decodeCursor(cursor?: string | null) {
  if (!cursor) return null
  try {
    const json = Buffer.from(cursor, "base64url").toString("utf8")
    const parsed = JSON.parse(json) as { performedAt: string; id: string }
    if (!parsed?.performedAt || !parsed?.id) return null
    return parsed
  } catch {
    return null
  }
}

function parseDiff(diff: AuditLogRow["diff"]): AuditDiff[] {
  if (!diff || typeof diff !== "object" || Array.isArray(diff)) {
    return []
  }

  return Object.entries(diff as Record<string, { old?: unknown; new?: unknown }>).map(([field, payload]) => ({
    field,
    before: (payload?.old ?? null) as unknown,
    after: (payload?.new ?? null) as unknown,
  }))
}

function fallbackSummary(row: AuditLogRow, diff: AuditDiff[]) {
  const entityPart = `${row.entity_type}[${row.entity_id ?? "n/a"}]`
  if (row.action === "CREATE") {
    return `${entityPart} created`
  }
  if (row.action === "DELETE") {
    return `${entityPart} deleted`
  }
  if (diff.length > 0) {
    const changes = diff.map((d) => d.field).join(", ")
    return `${entityPart} updated (${changes})`
  }
  return `${entityPart} updated`
}

export function mapAuditRow(row: AuditLogRow): AuditLogResponse {
  const diff = parseDiff(row.diff)
  const message = row.summary ?? fallbackSummary(row, diff)
  const performedAt = new Date(row.performed_at)

  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    action: row.action,
    actor: row.actor_name ?? row.actor_id ?? "system",
    actorId: row.actor_id,
    at: performedAt,
    performedAt,
    diff,
    message,
    oldValues: (row.old_values as Record<string, unknown>) ?? null,
    newValues: (row.new_values as Record<string, unknown>) ?? null,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    sessionId: row.session_id,
  }
}

export async function queryAuditLogs(
  client: SupabaseServerClient,
  filters: AuditLogFilters,
  options: { cursor?: string | null; limit?: number } = {},
): Promise<AuditLogQueryResult> {
  const limit = Math.min(Math.max(options.limit ?? filters.limit ?? 50, 1), 200)
  let query = client
    .from("audit_logs")
    .select("*")
    .order("performed_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit)

  if (filters.entityId) {
    query = query.eq("entity_id", filters.entityId)
  }
  if (filters.entityTypes && filters.entityTypes.length > 0) {
    query = query.in("entity_type", filters.entityTypes)
  }
  if (filters.actions && filters.actions.length > 0) {
    query = query.in("action", filters.actions)
  }
  if (filters.actorId) {
    query = query.eq("actor_id", filters.actorId)
  }
  if (filters.actorName) {
    query = query.ilike("actor_name", `%${filters.actorName}%`)
  }
  if (filters.search) {
    const sanitized = filters.search.replace(/,/g, "\\,")
    const pattern = `%${sanitized}%`
    query = query.or(
      [
        `summary.ilike.${pattern}`,
        `actor_name.ilike.${pattern}`,
        `entity_type.ilike.${pattern}`,
      ].join(","),
    )
  }
  if (filters.from) {
    query = query.gte("performed_at", filters.from)
  }
  if (filters.to) {
    query = query.lte("performed_at", filters.to)
  }

  const decodedCursor = decodeCursor(options.cursor)
  if (decodedCursor) {
    query = query.or(
      [
        `performed_at.lt.${decodedCursor.performedAt}`,
        `and(performed_at.eq.${decodedCursor.performedAt},id.lt.${decodedCursor.id})`,
      ].join(","),
    )
  }

  const { data, error } = await query
  if (error) {
    throw new Error(error.message)
  }

  const items = (data ?? []).map(mapAuditRow)
  const lastRow = data && data.length > 0 ? data[data.length - 1] : null
  const nextCursor = items.length === limit && lastRow ? encodeCursor(lastRow) : undefined

  return { items, nextCursor }
}
