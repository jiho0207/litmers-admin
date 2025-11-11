"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Loader2, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/contexts/auth-context"
import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/types.gen"
import { usePeopleManagementPermission } from "@/lib/hooks/use-permissions"
import { cn } from "@/lib/utils"

type ApprovalRow = Database["public"]["Tables"]["approvals"]["Row"]

type ApprovalWithUser = ApprovalRow & {
  user_email?: string
  user_full_name?: string
  user_company?: string
}

type ApprovalListProps = {
  onApprove: (approval: ApprovalRow) => void
  onReject: (approval: ApprovalRow) => void
  onPendingCountChange?: (count: number) => void
  refreshKey?: number
}

export function ApprovalList({
  onApprove,
  onReject,
  onPendingCountChange,
  refreshKey,
}: ApprovalListProps) {
  const { session } = useAuth()
  const { allowed, loading: permissionLoading, error: permissionError } = usePeopleManagementPermission()
  const { toast } = useToast()
  const supabase = useMemo(() => getBrowserSupabaseClient(), [])
  const [approvals, setApprovals] = useState<ApprovalWithUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadApprovals = useCallback(async () => {
    if (!allowed) {
      setLoading(false)
      return
    }

    setLoading(true)
    const { data: approvalsData, error: fetchError } = await supabase
      .from("approvals")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: true })

    if (fetchError) {
      setError(fetchError.message)
      toast({
        title: "승인 요청을 불러오지 못했습니다",
        description: fetchError.message,
        variant: "destructive",
      })
      setLoading(false)
      return
    }

    const approvals: ApprovalRow[] = (approvalsData ?? []) as ApprovalRow[]

    // Fetch user information for each approval
    const approvalsWithUser: ApprovalWithUser[] = await Promise.all(
      approvals.map(async (approval): Promise<ApprovalWithUser> => {
        try {
          // Use absolute URL to avoid path duplication issues
          const apiUrl = typeof window !== "undefined" 
            ? `${window.location.origin}/api/approvals/${approval.id}/user`
            : `/api/approvals/${approval.id}/user`
          const response = await fetch(apiUrl, {
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
          })
          
          if (response.ok) {
            const data = await response.json()
            const user = data.user
            return {
              ...approval,
              user_email: user?.email,
              user_full_name: user?.metadata?.full_name,
              user_company: user?.metadata?.company,
            }
          } else {
            const errorData = await response.json().catch(() => ({}))
            console.error(
              `Failed to fetch user info for approval ${approval.id}:`,
              response.status,
              errorData.error || response.statusText,
            )
          }
        } catch (err) {
          console.error(`Failed to fetch user info for approval ${approval.id}:`, err)
        }
        return {
          ...approval,
          user_email: undefined,
          user_full_name: undefined,
          user_company: undefined,
        }
      }),
    )

    setApprovals(approvalsWithUser)
    setError(null)
    onPendingCountChange?.(approvalsWithUser.length)
    setLoading(false)
  }, [allowed, supabase, toast, onPendingCountChange])

  useEffect(() => {
    if (!allowed || !session) return
    void loadApprovals()
  }, [allowed, session, loadApprovals, refreshKey])

  useEffect(() => {
    if (!allowed) return

    const channel = supabase
      .channel("pending-approvals")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "approvals" },
        async (payload) => {
          switch (payload.eventType) {
            case "INSERT": {
              const newRow = payload.new as ApprovalRow
              if (newRow.status !== "pending") return
              
              // Fetch user info for new approval
              try {
                const apiUrl = typeof window !== "undefined"
                  ? `${window.location.origin}/api/approvals/${newRow.id}/user`
                  : `/api/approvals/${newRow.id}/user`
                const response = await fetch(apiUrl, {
                  credentials: "include",
                  headers: {
                    "Content-Type": "application/json",
                  },
                })
                if (response.ok) {
                  const { user } = await response.json()
                  const approvalWithUser: ApprovalWithUser = {
                    ...newRow,
                    user_email: user?.email,
                    user_full_name: user?.metadata?.full_name,
                    user_company: user?.metadata?.company,
                  }
                  setApprovals((prev) => {
                    const next = [...prev.filter((row) => row.id !== approvalWithUser.id), approvalWithUser].sort(
                      (a, b) => a.created_at.localeCompare(b.created_at),
                    )
                    onPendingCountChange?.(next.length)
                    return next
                  })
                } else {
                  // If user fetch fails, still add the approval without user info
                  console.error(`Failed to fetch user info for new approval ${newRow.id}:`, response.status)
                  setApprovals((prev) => {
                    const next = [...prev.filter((row) => row.id !== newRow.id), newRow].sort((a, b) =>
                      a.created_at.localeCompare(b.created_at),
                    )
                    onPendingCountChange?.(next.length)
                    return next
                  })
                }
              } catch (err) {
                console.error(`Failed to fetch user info for new approval ${newRow.id}:`, err)
                setApprovals((prev) => {
                  const next = [...prev.filter((row) => row.id !== newRow.id), newRow].sort((a, b) =>
                    a.created_at.localeCompare(b.created_at),
                  )
                  onPendingCountChange?.(next.length)
                  return next
                })
              }
              break
            }
            case "UPDATE": {
              const newRow = payload.new as ApprovalRow
              setApprovals((prev) => {
                const existingIndex = prev.findIndex((row) => row.id === newRow.id)
                let next = prev
                if (newRow.status !== "pending") {
                  next = prev.filter((row) => row.id !== newRow.id)
                } else if (existingIndex >= 0) {
                  next = [...prev]
                  next[existingIndex] = { ...next[existingIndex], ...newRow }
                } else {
                  // If status changed to pending, fetch user info
                  const apiUrl = typeof window !== "undefined"
                    ? `${window.location.origin}/api/approvals/${newRow.id}/user`
                    : `/api/approvals/${newRow.id}/user`
                  fetch(apiUrl, {
                    credentials: "include",
                    headers: {
                      "Content-Type": "application/json",
                    },
                  })
                    .then((res) => {
                      if (res.ok) {
                        return res.json()
                      }
                      throw new Error(`HTTP ${res.status}`)
                    })
                    .then(({ user }) => {
                      const approvalWithUser: ApprovalWithUser = {
                        ...newRow,
                        user_email: user?.email,
                        user_full_name: user?.metadata?.full_name,
                        user_company: user?.metadata?.company,
                      }
                      setApprovals((p) => {
                        const n = [...p, approvalWithUser].sort((a, b) =>
                          a.created_at.localeCompare(b.created_at),
                        )
                        onPendingCountChange?.(n.length)
                        return n
                      })
                    })
                    .catch((err) => {
                      console.error(`Failed to fetch user info for approval ${newRow.id}:`, err)
                      setApprovals((p) => {
                        const n = [...p, newRow].sort((a, b) => a.created_at.localeCompare(b.created_at))
                        onPendingCountChange?.(n.length)
                        return n
                      })
                    })
                  return prev
                }
                onPendingCountChange?.(next.length)
                return next
              })
              break
            }
            case "DELETE": {
              const deletedId = (payload.old as ApprovalRow).id
              setApprovals((prev) => {
                const next = prev.filter((row) => row.id !== deletedId)
                onPendingCountChange?.(next.length)
                return next
              })
              break
            }
          }
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [allowed, supabase, onPendingCountChange])

  if (permissionLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        권한을 확인하는 중입니다...
      </div>
    )
  }

  if (!allowed) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>승인 권한이 필요합니다</CardTitle>
          <CardDescription>
            사람 관리 권한(accessPeopleManagement)이 있는 계정만 승인 요청을 확인할 수 있습니다.
          </CardDescription>
        </CardHeader>
        {permissionError && <CardContent className="text-sm text-destructive">{permissionError}</CardContent>}
      </Card>
    )
  }

  return (
    <Card className="border-muted">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>가입 승인 요청</CardTitle>
          <CardDescription>대기 중인 신규 사용자 요청을 검토하고 처리하세요.</CardDescription>
        </div>
        <Button variant="ghost" size="icon" onClick={() => loadApprovals()} disabled={loading}>
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex flex-col gap-2">
            <SkeletonRow />
            <SkeletonRow />
          </div>
        ) : approvals.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            현재 대기 중인 승인 요청이 없습니다.
          </div>
        ) : (
          <div className="space-y-3">
            {approvals.map((approval) => (
              <div
                key={approval.id}
                className="flex flex-col gap-3 rounded-xl border p-4 transition hover:border-primary/40 md:flex-row md:items-center md:gap-0"
              >
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {approval.user_full_name ?? "이름 미입력"}
                    <Badge variant="outline">신규</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{approval.user_email ?? "이메일 없음"}</p>
                  <p className="text-xs text-muted-foreground">
                    {approval.user_company ?? "회사 미입력"} • 신청일 {formatDate(approval.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => onReject(approval)}>
                    거절
                  </Button>
                  <Button size="sm" onClick={() => onApprove(approval)}>
                    승인
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        {error && !loading && <p className="mt-4 text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  )
}

function SkeletonRow() {
  return <div className="h-20 animate-pulse rounded-xl border bg-muted/30" />
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value))
}
