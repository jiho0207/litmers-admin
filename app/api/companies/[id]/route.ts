import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requirePeopleManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"
import { contactSchema, optionalTextField, websiteField } from "@/lib/validators/company"

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  businessRegistrationNumber: optionalTextField,
  address: optionalTextField,
  website: websiteField,
  notes: optionalTextField,
  contacts: z.array(contactSchema).optional(),
})

function normalizeContacts(contacts: z.infer<typeof contactSchema>[], companyId: string) {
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

async function fetchCompany(service: Awaited<ReturnType<typeof getServiceSupabaseClient>>, id: string) {
  return service
    .from("companies")
    .select("*, company_contacts(*)")
    .eq("id", id)
    .single()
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

/**
 * @swagger
 * /api/companies/{id}:
 *   get:
 *     summary: Get a single company by ID
 *     description: Retrieves detailed information about a specific company including all contacts. Requires accessPeopleManagement permission.
 *     tags:
 *       - Companies
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Company ID
 *     responses:
 *       200:
 *         description: Company retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Company'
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
 *       404:
 *         description: Company not found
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
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requirePeopleManagementAccess()
    const { id } = await params
    const service = await getServiceSupabaseClient()
    const { data, error } = await fetchCompany(service, id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: error.code === "PGRST116" ? 404 : 500 })
    }

    return NextResponse.json(mapCompanyRow(data))
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("Failed to fetch company:", error)
    return NextResponse.json({ error: "Failed to fetch company" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/companies/{id}:
 *   put:
 *     summary: Update a company
 *     description: Updates company information including name, business registration number, address, website, notes, and contacts. Validates duplicate names and business registration numbers. Requires accessPeopleManagement permission.
 *     tags:
 *       - Companies
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Company ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CompanyUpdatePayload'
 *     responses:
 *       200:
 *         description: Company updated successfully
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
 *       404:
 *         description: Company not found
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
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requirePeopleManagementAccess()
    const { id } = await params
    const service = await getServiceSupabaseClient()
    const body = await request.json()
    const payload = updateSchema.parse(body)

    if (!Object.keys(payload).length) {
      return NextResponse.json({ error: "업데이트할 항목이 없습니다." }, { status: 400 })
    }

    if (payload.name) {
      const { count: duplicateCount } = await service
        .from("companies")
        .select("id", { head: true, count: "exact" })
        .ilike("name", payload.name.trim())
        .neq("id", id)

      if ((duplicateCount ?? 0) > 0) {
        return NextResponse.json({ error: "이미 동일한 이름의 회사가 존재합니다." }, { status: 409 })
      }
    }

    if (payload.businessRegistrationNumber) {
      const existing = await findCompanyByBusinessRegistration(
        service,
        payload.businessRegistrationNumber,
        id,
      )
      if (existing) {
        return NextResponse.json(
          { error: `동일한 사업자등록번호가 이미 존재합니다: ${existing.name}` },
          { status: 400 },
        )
      }
    }

    if (
      payload.name ||
      payload.businessRegistrationNumber !== undefined ||
      payload.address !== undefined ||
      payload.website !== undefined ||
      payload.notes !== undefined
    ) {
      const { error } = await service
        .from("companies")
        .update({
          ...(payload.name ? { name: payload.name } : {}),
          business_registration_number: payload.businessRegistrationNumber ?? null,
          address: payload.address ?? null,
          website: payload.website ?? null,
          notes: payload.notes ?? null,
        })
        .eq("id", id)

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
    }

    if (payload.contacts) {
      await service.from("company_contacts").delete().eq("company_id", id)
      const rows = normalizeContacts(payload.contacts, id)
      if (rows.length) {
        const { error } = await service.from("company_contacts").insert(rows)
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 })
        }
      }
    }

    const { data, error } = await fetchCompany(service, id)
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(mapCompanyRow(data))
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 422 })
    }
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("Failed to update company:", error)
    return NextResponse.json({ error: "Failed to update company" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/companies/{id}:
 *   delete:
 *     summary: Delete a company
 *     description: Deletes a company and all associated contacts. Requires accessPeopleManagement permission.
 *     tags:
 *       - Companies
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Company ID
 *     responses:
 *       200:
 *         description: Company deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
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
 *       400:
 *         description: Bad request - company deletion failed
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
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requirePeopleManagementAccess()
    const { id } = await params
    const service = await getServiceSupabaseClient()
    await service.from("company_contacts").delete().eq("company_id", id)
    const { error } = await service.from("companies").delete().eq("id", id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("Failed to delete company:", error)
    return NextResponse.json({ error: "Failed to delete company" }, { status: 500 })
  }
}
