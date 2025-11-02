// Utility functions for deriving contract status

import type { Contract } from "../types"

export type ContractStatus = "예정" | "진행" | "완료" | "연체"

export function getContractStatus(contract: Contract): ContractStatus {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const allPaid = contract.milestones.every((m) => m.paid)
  const anyPaid = contract.milestones.some((m) => m.paid)
  const hasOverdue = contract.milestones.some((m) => {
    if (m.paid || !m.dueDate) return false
    const dueDate = new Date(m.dueDate)
    dueDate.setHours(0, 0, 0, 0)
    return dueDate < today
  })

  if (hasOverdue) return "연체"
  if (contract.actualEndDate && allPaid) return "완료"
  if (contract.startDate) {
    const startDate = new Date(contract.startDate)
    startDate.setHours(0, 0, 0, 0)
    if (startDate <= today && anyPaid) return "진행"
  }
  return "예정"
}

export function getUnpaidAmount(contract: Contract): number {
  return contract.milestones.filter((m) => !m.paid).reduce((sum, m) => sum + m.amount, 0)
}

export function getMilestonesSumMismatch(contract: Contract): number {
  const sum = contract.milestones.reduce((total, m) => total + m.amount, 0)
  return sum - contract.amount
}
