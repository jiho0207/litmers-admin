import { NextResponse } from "next/server"

import { createScopedServerClient } from "./server"

export class AuthorizationError extends Error {
  status: number

  constructor(message: string, status = 403) {
    super(message)
    this.name = "AuthorizationError"
    this.status = status
  }
}

export async function requirePeopleManagementAccess() {
  const supabase = createScopedServerClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    throw new AuthorizationError(error.message, 401)
  }

  if (!session) {
    throw new AuthorizationError("Unauthorized", 401)
  }

  // First, find the person by email
  const { data: personData, error: personError } = await supabase
    .from("people")
    .select("id")
    .eq("email", session.user.email)
    .single()

  if (personError || !personData) {
    throw new AuthorizationError(personError?.message ?? "Person not found", 403)
  }

  // Then, check permissions using person_id
  const { data, error: permissionError } = await supabase
    .from("person_permissions")
    .select("workforce_menu_access")
    .eq("person_id", personData.id)
    .single()

  if (permissionError) {
    throw new AuthorizationError(permissionError.message, 403)
  }

  if (!data?.workforce_menu_access) {
    throw new AuthorizationError("Forbidden", 403)
  }

  return { session }
}

export function handleAuthorizationError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }
  return null
}
