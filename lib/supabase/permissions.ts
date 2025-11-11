import { NextResponse } from "next/server"

export class AuthorizationError extends Error {
  status: number

  constructor(message: string, status = 403) {
    super(message)
    this.name = "AuthorizationError"
    this.status = status
  }
}

export function handleAuthorizationError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }
  return null
}
