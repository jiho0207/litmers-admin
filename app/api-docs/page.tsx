"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"

// Dynamically import SwaggerUI to avoid SSR issues
const SwaggerUI = dynamic(() => import("swagger-ui-react"), { ssr: false })
import "swagger-ui-react/swagger-ui.css"

export default function ApiDocsPage() {
  const [spec, setSpec] = useState<any>(null)

  useEffect(() => {
    // Fetch OpenAPI spec from API endpoint
    fetch("/api/openapi.json")
      .then((res) => res.json())
      .then((data) => setSpec(data))
      .catch((error) => {
        console.error("Failed to load OpenAPI spec:", error)
        // Fallback to basic spec if API endpoint fails
        setSpec({
          openapi: "3.0.0",
          info: {
            title: "Litmers Admin API",
            version: "1.0.0",
            description: "API documentation for Litmers Admin System",
          },
          paths: {},
        })
      })
  }, [])

  if (!spec) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Loading API Documentation...</h1>
          <p className="mt-2 text-muted-foreground">Please wait while we load the API specification.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <SwaggerUI
        spec={spec}
        deepLinking={true}
        displayOperationId={false}
        defaultModelsExpandDepth={1}
        defaultModelExpandDepth={1}
        docExpansion="list"
        filter={true}
        showExtensions={true}
        showCommonExtensions={true}
      />
    </div>
  )
}

