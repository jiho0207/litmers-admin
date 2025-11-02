"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import type { Company } from "@/lib/types"
import { formatDateTime } from "@/lib/utils/format"

interface CompaniesTableProps {
  companies: Company[]
  contracts: Array<{ id: string; companyId: string; createdAt: Date }>
  onRowClick: (company: Company) => void
}

export function CompaniesTable({ companies, contracts, onRowClick }: CompaniesTableProps) {
  const getRecentContractCount = (companyId: string) => {
    const threeMonthsAgo = new Date()
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)

    return contracts.filter((c) => {
      return c.companyId === companyId && new Date(c.createdAt) >= threeMonthsAgo
    }).length
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>회사명</TableHead>
            <TableHead>사업자등록번호</TableHead>
            <TableHead>담당자 수</TableHead>
            <TableHead>최근 계약 수</TableHead>
            <TableHead>최근 활동</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {companies.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground">
                회사가 없습니다.
              </TableCell>
            </TableRow>
          ) : (
            companies.map((company) => {
              const recentContractCount = getRecentContractCount(company.id)
              const primaryContact = company.contacts.find((c) => c.isPrimary)

              return (
                <TableRow
                  key={company.id}
                  className="cursor-pointer hover:bg-accent"
                  onClick={() => onRowClick(company)}
                >
                  <TableCell>
                    <div>
                      <p className="font-medium">{company.name}</p>
                      {primaryContact && (
                        <p className="text-xs text-muted-foreground mt-1">주 담당자: {primaryContact.name}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {company.businessRegistrationNumber ? (
                      <span className="text-sm">{company.businessRegistrationNumber}</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{company.contacts.length}명</Badge>
                  </TableCell>
                  <TableCell>
                    {recentContractCount > 0 ? (
                      <span className="text-sm">{recentContractCount}건 (최근 3개월)</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">없음</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDateTime(company.updatedAt)}</TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
