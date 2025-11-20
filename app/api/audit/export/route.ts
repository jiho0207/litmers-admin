import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { format } from "date-fns"

import { handleAuthorizationError, requireAdminDashboardAccess } from "@/lib/auth/permissions"
import { parseAuditQueryParams } from "@/lib/audit/filters"
import { queryAuditLogs, type AuditLogResponse } from "@/lib/audit/server"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

type ExportFormat = "csv" | "json" | "pdf"

function csvEscape(value: unknown) {
  if (value === null || value === undefined) return ""
  const str = String(value)
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function toCsv(items: AuditLogResponse[]) {
  const headers = [
    "id",
    "timestamp",
    "entityType",
    "entityId",
    "action",
    "actor",
    "message",
    "diff",
  ]
  const rows = items.map((item) => [
    item.id,
    item.at.toISOString(),
    item.entityType,
    item.entityId,
    item.action,
    item.actor,
    item.message,
    item.diff.map((d) => `${d.field}: ${d.before ?? "∅"} -> ${d.after ?? "∅"}`).join(" | "),
  ])

  return [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n")
}

function toJson(items: AuditLogResponse[]) {
  return JSON.stringify(
    items.map((item) => ({
      ...item,
      at: item.at.toISOString(),
      performedAt: item.performedAt.toISOString(),
    })),
    null,
    2,
  )
}

function chunk<T>(arr: T[], size: number) {
  const chunks: T[][] = []
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size))
  }
  return chunks
}

function escapePdfText(input: string) {
  return input.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)").replace(/\r?\n/g, "\\n")
}

function buildContentStream(lines: string[]) {
  const top = 790
  const lineHeight = 16
  return lines
    .map((line, index) => {
      const y = top - index * lineHeight
      return `BT /F1 10 Tf 1 0 0 1 40 ${y} Tm (${escapePdfText(line)}) Tj ET`
    })
    .join("\n")
}

function buildPdf(lines: string[]) {
  const linesPerPage = 44
  const pageChunks = chunk(lines, linesPerPage)
  if (pageChunks.length === 0) {
    pageChunks.push(["No audit logs available"])
  }

  const catalogRef = 1
  const pagesRef = 2
  const fontRef = 3
  let nextRef = 4

  const contentRefs: number[] = []
  const pageRefs: number[] = []
  const objects: Record<number, string> = {}

  const setObject = (ref: number, body: string) => {
    objects[ref] = `${ref} 0 obj\n${body}\nendobj\n`
  }

  for (const chunkLines of pageChunks) {
    const content = buildContentStream(chunkLines)
    const length = Buffer.byteLength(content, "utf8")
    const contentRef = nextRef++
    const pageRef = nextRef++
    contentRefs.push(contentRef)
    pageRefs.push(pageRef)
    setObject(contentRef, `<< /Length ${length} >>\nstream\n${content}\nendstream`)
  }

  setObject(
    pagesRef,
    `<< /Type /Pages /Count ${pageRefs.length} /Kids [${pageRefs.map((ref) => `${ref} 0 R`).join(" ")}] >>`,
  )

  setObject(fontRef, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")

  pageRefs.forEach((pageRef, index) => {
    const contentRef = contentRefs[index]
    setObject(
      pageRef,
      `<< /Type /Page /Parent ${pagesRef} 0 R /MediaBox [0 0 612 792] /Contents ${contentRef} 0 R /Resources << /Font << /F1 ${fontRef} 0 R >> >> >>`,
    )
  })

  setObject(catalogRef, `<< /Type /Catalog /Pages ${pagesRef} 0 R >>`)

  const maxRef = nextRef - 1
  const header = "%PDF-1.4\n"
  let body = ""
  const offsets: number[] = [0]

  for (let ref = 1; ref <= maxRef; ref++) {
    const object = objects[ref]
    if (!object) {
      throw new Error(`Missing PDF object for ref ${ref}`)
    }
    const offset = Buffer.byteLength(header + body, "utf8")
    offsets.push(offset)
    body += object
  }

  const xrefStart = Buffer.byteLength(header + body, "utf8")
  const xrefEntries = offsets
    .map((offset) => offset.toString().padStart(10, "0"))
    .map((offset, index) => `${offset} ${index === 0 ? "65535 f" : "00000 n"}`)
    .join("\n")

  const xref = `xref\n0 ${maxRef + 1}\n${xrefEntries}\ntrailer\n<< /Size ${maxRef + 1} /Root ${catalogRef} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`

  return Buffer.from(header + body + xref, "utf8")
}

function buildPdfLines(items: AuditLogResponse[]) {
  const lines: string[] = []
  lines.push(`Audit Log Export - ${new Date().toISOString()}`)
  lines.push(`Total entries: ${items.length}`)
  lines.push("")

  items.forEach((item, index) => {
    const timestamp = format(item.at, "yyyy-MM-dd HH:mm:ss")
    lines.push(`${index + 1}. [${timestamp}] ${item.entityType} ${item.action}`)
    lines.push(`   ${item.message}`)
    if (item.actor) {
      lines.push(`   Actor: ${item.actor}${item.actorId ? ` (${item.actorId})` : ""}`)
    }
    if (item.diff.length > 0) {
      lines.push(
        `   Changes: ${item.diff
          .map((diff) => `${diff.field} ${diff.before ?? "∅"} -> ${diff.after ?? "∅"}`)
          .join("; ")}`,
      )
    }
    lines.push("")
  })

  return lines
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminDashboardAccess()
    const service = await getServiceSupabaseClient()
    const { searchParams } = new URL(request.url)
    const filters = parseAuditQueryParams(searchParams)
    const formatParam = (searchParams.get("format") ?? "csv").toLowerCase() as ExportFormat
    const format: ExportFormat = ["csv", "json", "pdf"].includes(formatParam) ? formatParam : "csv"

    const { cursor, ...rest } = filters
    const { items } = await queryAuditLogs(service, rest, {
      cursor,
      limit: rest.limit ?? 1000,
    })

    if (format === "json") {
      const payload = toJson(items)
      return new NextResponse(payload, {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="audit-logs-${Date.now()}.json"`,
        },
      })
    }

    if (format === "pdf") {
      const buffer = buildPdf(buildPdfLines(items))
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="audit-logs-${Date.now()}.pdf"`,
        },
      })
    }

    const csv = toCsv(items)
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="audit-logs-${Date.now()}.csv"`,
      },
    })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("[Audit Export API] Failed to export logs", error)
    return NextResponse.json({ error: "Failed to export audit logs" }, { status: 500 })
  }
}
