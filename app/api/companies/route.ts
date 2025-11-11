import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requirePeopleManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"
import { companySchema, type CompanyPayload } from "@/lib/validators/company"

function normalizeContacts(contacts: CompanyPayload["contacts"], companyId: string) {
  if (!contacts.length) {
    return []
  }

  const hasPrimary = contacts.some((contact) => contact.isPrimary)

  return contacts.map((contact, index) => ({
    id: contact.id ?? crypto.randomUUID(),
    company_id: companyId,
    name: contact.name,
    phone: contact.phone ?? null,
    email: contact.email ?? null,
    role: contact.role ?? null,
    notes: contact.notes ?? null,
    is_primary: contact.isPrimary ?? (!hasPrimary && index === 0),
  }))
}

function mapCompanyRow(row: any) {
  return {
    id: row.id,
    name: row.name,
    businessRegistrationNumber: row.business_registration_number ?? undefined,
    address: row.address ?? undefined,
    website: row.website ?? undefined,
    notes: row.notes ?? undefined,
    contacts: (row.company_contacts ?? []).map((contact: any) => ({
      id: contact.id,
      name: contact.name,
      phone: contact.phone ?? undefined,
      email: contact.email ?? undefined,
      role: contact.role ?? undefined,
      notes: contact.notes ?? undefined,
      isPrimary: contact.is_primary,
    })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function findCompanyByBusinessRegistration(
  service: Awaited<ReturnType<typeof getServiceSupabaseClient>>,
  registrationNumber: string,
  excludeId?: string,
) {
  if (!registrationNumber) return null
  let query = service
    .from("companies")
    .select("id,name")
    .eq("business_registration_number", registrationNumber.trim())
    .limit(1)

  if (excludeId) {
    query = query.neq("id", excludeId)
  }

  const { data, error } = await query.maybeSingle()

  if (error && error.code !== "PGRST116") {
    throw new Error(error.message)
  }

  return data
}

/**
 * @swagger
 * /api/companies:
 *   get:
 *     summary: Get list of companies with pagination and search
 *     description: Retrieves a paginated list of companies with optional search filtering. Requires accessPeopleManagement permission.
 *     tags:
 *       - Companies
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search query to filter companies by name or notes
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *           maximum: 50
 *         description: Maximum number of items to return
 *       - in: query
 *         name: cursor
 *         schema:
 *           type: string
 *         description: Cursor for pagination
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           default: created_at
 *         description: Field to sort by
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: List of companies retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CompaniesListResponse'
 *       401:
 *         description: Unauthorized - missing or invalid authentication
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - missing required permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export async function GET(request: NextRequest) {
  try {
    await requirePeopleManagementAccess()
    const service = await getServiceSupabaseClient()

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const limit = Math.min(Number(searchParams.get("limit") ?? "20"), 50)
    const cursor = searchParams.get("cursor")
    const sort = searchParams.get("sort") ?? "created_at"
    const order = (searchParams.get("order") ?? "desc").toLowerCase() === "asc" ? "asc" : "desc"

    let query = service
      .from("companies")
      .select("*, company_contacts(*)")
      .order(sort, { ascending: order === "asc" })

    if (cursor) {
      query = query[order === "asc" ? "gt" : "lt"](sort, cursor)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,notes.ilike.%${search}%`)
    }

    const { data, error } = await query.limit(limit + 1)
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const rows = data ?? []
    const hasNext = rows.length > limit
    const items = hasNext ? rows.slice(0, limit) : rows
    const nextCursor = hasNext ? items[items.length - 1]?.created_at ?? null : null

    return NextResponse.json({
      items: items.map(mapCompanyRow),
      nextCursor,
    })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("Failed to fetch companies:", error)
    return NextResponse.json({ error: "Failed to fetch companies" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/companies:
 *   post:
 *     summary: Create a new company
 *     description: Creates a new company with contacts. Validates duplicate company names and business registration numbers. Requires accessPeopleManagement permission.
 *     tags:
 *       - Companies
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CompanyCreatePayload'
 *     responses:
 *       201:
 *         description: Company created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Company'
 *       400:
 *         description: Invalid payload, duplicate company name, or duplicate business registration number
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - missing or invalid authentication
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - missing required permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Conflict - duplicate company name exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       422:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export async function POST(request: NextRequest) {
  try {
    const { session } = await requirePeopleManagementAccess()
    const service = await getServiceSupabaseClient()
    const body = await request.json()
    const payload = companySchema.parse(body)

    const companyId = crypto.randomUUID()

    const { count: duplicateNameCount } = await service
      .from("companies")
      .select("id", { head: true, count: "exact" })
      .ilike("name", payload.name.trim())

    if ((duplicateNameCount ?? 0) > 0) {
      return NextResponse.json({ error: "이미 동일한 이름의 회사가 존재합니다." }, { status: 409 })
    }

    if (payload.businessRegistrationNumber) {
      const existing = await findCompanyByBusinessRegistration(service, payload.businessRegistrationNumber)
      if (existing) {
        return NextResponse.json(
          { error: `동일한 사업자등록번호가 이미 존재합니다: ${existing.name}` },
          { status: 400 },
        )
      }
    }

    const { error: companyError } = await service.from("companies").insert({
      id: companyId,
      name: payload.name,
      business_registration_number: payload.businessRegistrationNumber ?? null,
      address: payload.address ?? null,
      website: payload.website ?? null,
      notes: payload.notes ?? null,
    })

    if (companyError) {
      return NextResponse.json({ error: companyError.message }, { status: 400 })
    }

    const contactRows = normalizeContacts(payload.contacts, companyId)
    if (contactRows.length) {
      const { error: contactError } = await service.from("company_contacts").insert(contactRows)
      if (contactError) {
        return NextResponse.json({ error: contactError.message }, { status: 400 })
      }
    }

    const { data } = await service
      .from("companies")
      .select("*, company_contacts(*)")
      .eq("id", companyId)
      .single()

    return NextResponse.json(mapCompanyRow(data), { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 422 })
    }
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("Failed to create company:", error)
    return NextResponse.json({ error: "Failed to create company" }, { status: 500 })
  }
}
