import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider } from "@/lib/contexts/auth-context"
import { ApprovalNotificationListener } from "@/components/approvals/approval-notifier"
import { QueryProvider } from "@/components/providers/query-provider"
import { SupabaseRealtimeProvider } from "@/components/providers/supabase-realtime-provider"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "외주 관리 시스템",
  description: "외주개발사 내부 어드민",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko">
      <body className={`font-sans antialiased`}>
        <AuthProvider>
          <QueryProvider>
            <SupabaseRealtimeProvider />
            <ApprovalNotificationListener />
            {children}
          </QueryProvider>
        </AuthProvider>
        <Toaster />
      </body>
    </html>
  )
}
