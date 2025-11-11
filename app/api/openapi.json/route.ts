import { NextRequest, NextResponse } from "next/server"

import { swaggerSpec } from "@/lib/swagger/openapi"

export async function GET(request: NextRequest) {
  // Update server URL based on request origin
  const origin = request.headers.get("origin") || request.nextUrl.origin
  const spec = {
    ...swaggerSpec,
    servers: [
      {
        url: `${origin}/api`,
        description: "API Server",
      },
    ],
  }

  return NextResponse.json(spec)
}

