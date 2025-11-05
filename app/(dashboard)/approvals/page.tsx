'use client';

import { ApprovalTable } from "@/components/approvals/approval-table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AdminOnlyRoute } from "@/components/auth/admin-only-route"

export default function ApprovalsPage() {
  return (
    <AdminOnlyRoute>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">회원가입 승인 관리</h1>
          <p className="text-gray-600 mt-2">
            신규 회원가입 신청을 검토하고 승인하거나 거절합니다
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>승인 대기 목록</CardTitle>
            <CardDescription>
              기존 인력과 연결하거나 신규 인력으로 등록할 수 있습니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ApprovalTable />
          </CardContent>
        </Card>
      </div>
    </AdminOnlyRoute>
  )
}

