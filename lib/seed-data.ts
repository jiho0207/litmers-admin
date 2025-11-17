// Seed data for testing

import { dataStore } from "./store"
import type { Company, Person, Contract, Project, ContractCategory, TimeEntry } from "./types"
import { formatDate } from "./utils/format"

export function seedData() {
  // Clear existing data
  dataStore.companies = []
  dataStore.people = []
  dataStore.contracts = []
  dataStore.projects = []
  dataStore.timeEntries = []
  dataStore.auditLogs = []

  // Seed People
  const salesPeople: Person[] = [
    {
      id: "person-1",
      name: "김세일즈",
      role: "Sales",
      contractType: "정규직",
      annualSalary: 50000000,
      skillStacks: ["영업", "제안"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-2",
      name: "이영업",
      role: "Sales",
      contractType: "정규직",
      annualSalary: 48000000,
      skillStacks: ["영업", "고객관리"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
  ]

  const pmPeople: Person[] = [
    {
      id: "person-3",
      name: "박PM",
      role: "PM",
      contractType: "정규직",
      annualSalary: 60000000,
      skillStacks: ["프로젝트관리", "Jira", "Agile"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-4",
      name: "최관리",
      role: "PM",
      contractType: "정규직",
      annualSalary: 58000000,
      skillStacks: ["프로젝트관리", "Notion"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-5",
      name: "정매니저",
      role: "PM",
      contractType: "계약직",
      annualSalary: 55000000,
      skillStacks: ["프로젝트관리"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
  ]

  const devPeople: Person[] = [
    {
      id: "person-6",
      name: "강개발",
      role: "Dev",
      contractType: "정규직",
      annualSalary: 70000000,
      skillStacks: ["JavaScript", "React", "Node"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-7",
      name: "윤코더",
      role: "Dev",
      contractType: "정규직",
      annualSalary: 65000000,
      skillStacks: ["Python", "Django"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-8",
      name: "장프론트",
      role: "Dev",
      contractType: "프리랜서",
      annualSalary: 80000000,
      skillStacks: ["JavaScript", "React", "TypeScript"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-9",
      name: "임백엔드",
      role: "Dev",
      contractType: "정규직",
      annualSalary: 68000000,
      skillStacks: ["Node", "PostgreSQL"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-10",
      name: "한풀스택",
      role: "Dev",
      contractType: "계약직",
      annualSalary: 72000000,
      skillStacks: ["JavaScript", "React", "Node", "Python"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-11",
      name: "오시니어",
      role: "Dev",
      contractType: "정규직",
      annualSalary: 85000000,
      skillStacks: ["JavaScript", "React", "Node", "AWS"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
  ]

  const designerPeople: Person[] = [
    {
      id: "person-12",
      name: "서디자인",
      role: "Designer",
      contractType: "정규직",
      annualSalary: 55000000,
      skillStacks: ["Figma", "UI/UX"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-13",
      name: "권UI",
      role: "Designer",
      contractType: "프리랜서",
      annualSalary: 60000000,
      skillStacks: ["Figma", "Sketch", "UI/UX"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-14",
      name: "남UX",
      role: "Designer",
      contractType: "계약직",
      annualSalary: 52000000,
      skillStacks: ["Figma", "UX Research"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
  ]

  const nocodePeople: Person[] = [
    {
      id: "person-15",
      name: "문버블",
      role: "No-code",
      contractType: "프리랜서",
      annualSalary: 45000000,
      skillStacks: ["Bubble", "No-code"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-16",
      name: "배노코드",
      role: "No-code",
      contractType: "계약직",
      annualSalary: 42000000,
      skillStacks: ["Bubble", "Webflow", "No-code"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
  ]

  const qaPeople: Person[] = [
    {
      id: "person-17",
      name: "백QA",
      role: "QA",
      contractType: "정규직",
      annualSalary: 48000000,
      skillStacks: ["테스트", "QA"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "person-18",
      name: "황테스터",
      role: "QA",
      contractType: "계약직",
      annualSalary: 45000000,
      skillStacks: ["테스트", "Selenium"],
      active: true,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
  ]

  const allPeople = [...salesPeople, ...pmPeople, ...devPeople, ...designerPeople, ...nocodePeople, ...qaPeople]
  allPeople.forEach((person) => dataStore.addPerson(person, "seed"))

  // Seed Companies
  const companies: Company[] = [
    {
      id: "company-1",
      name: "테크스타트업",
      notes: "AI 기반 SaaS 회사",
      contacts: [
        { id: "contact-1", name: "김대표", phone: "010-1234-5678", email: "ceo@techstartup.com", isPrimary: true },
        { id: "contact-2", name: "이CTO", phone: "010-2345-6789", email: "cto@techstartup.com", isPrimary: false },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-2",
      name: "이커머스코리아",
      notes: "온라인 쇼핑몰",
      contacts: [
        { id: "contact-3", name: "박팀장", phone: "010-3456-7890", email: "park@ecommerce.kr", isPrimary: true },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-3",
      name: "핀테크솔루션",
      notes: "금융 IT 서비스",
      contacts: [
        { id: "contact-4", name: "최본부장", phone: "010-4567-8901", email: "choi@fintech.com", isPrimary: true },
        { id: "contact-5", name: "정과장", phone: "010-5678-9012", email: "jung@fintech.com", isPrimary: false },
        { id: "contact-6", name: "강대리", phone: "010-6789-0123", email: "kang@fintech.com", isPrimary: false },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-4",
      name: "헬스케어플랫폼",
      notes: "의료 정보 시스템",
      contacts: [
        { id: "contact-7", name: "윤이사", phone: "010-7890-1234", email: "yoon@healthcare.com", isPrimary: true },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-5",
      name: "에듀테크",
      notes: "온라인 교육 플랫폼",
      contacts: [
        { id: "contact-8", name: "장대표", phone: "010-8901-2345", email: "jang@edutech.com", isPrimary: true },
        { id: "contact-9", name: "임부장", phone: "010-9012-3456", email: "lim@edutech.com", isPrimary: false },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-6",
      name: "푸드딜리버리",
      notes: "음식 배달 서비스",
      contacts: [
        { id: "contact-10", name: "한팀장", phone: "010-0123-4567", email: "han@fooddelivery.com", isPrimary: true },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-7",
      name: "모빌리티서비스",
      notes: "차량 공유 플랫폼",
      contacts: [
        { id: "contact-11", name: "오대표", phone: "010-1234-5670", email: "oh@mobility.com", isPrimary: true },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-8",
      name: "부동산테크",
      notes: "부동산 중개 플랫폼",
      contacts: [
        { id: "contact-12", name: "서실장", phone: "010-2345-6701", email: "seo@proptech.com", isPrimary: true },
        { id: "contact-13", name: "권차장", phone: "010-3456-7012", email: "kwon@proptech.com", isPrimary: false },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-9",
      name: "패션커머스",
      notes: "의류 온라인 쇼핑몰",
      contacts: [
        { id: "contact-14", name: "남대표", phone: "010-4567-8023", email: "nam@fashion.com", isPrimary: true },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
    {
      id: "company-10",
      name: "게임스튜디오",
      notes: "모바일 게임 개발",
      contacts: [
        { id: "contact-15", name: "문PD", phone: "010-5678-9034", email: "moon@gamestudio.com", isPrimary: true },
        { id: "contact-16", name: "배팀장", phone: "010-6789-0145", email: "bae@gamestudio.com", isPrimary: false },
      ],
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    },
  ]

  companies.forEach((company) => dataStore.addCompany(company, "seed"))

  // Seed Contracts
  const contractTypes: ContractCategory[] = ["구독제", "턴키", "유지보수", "POC"]
  const projectTypeOptions = ["디자인", "코드", "버블", "기획"]
  const devModeOptions = ["JavaScript", "Node", "No-code", "Python"]

  const contracts: Contract[] = []
  for (let i = 0; i < 20; i++) {
    const salesOwner = salesPeople[i % salesPeople.length]
    const pmOwner = i % 3 === 0 ? undefined : pmPeople[i % pmPeople.length]
    const company = companies[i % companies.length]
    const contractType = contractTypes[i % contractTypes.length]

    const amount = (Math.floor(Math.random() * 15) + 5) * 10000000 // 50M ~ 200M
    const startDate = new Date(2025, 7 + Math.floor(i / 5), (i % 5) * 5 + 1) // Aug-Nov 2025
    const expectedEndDate = new Date(startDate)
    expectedEndDate.setMonth(
      expectedEndDate.getMonth() + (contractType === "구독제" ? 12 : Math.floor(Math.random() * 6) + 3),
    )

    const numMilestones = Math.floor(Math.random() * 3) + 2 // 2-4 milestones
    const milestones = []
    for (let j = 0; j < numMilestones; j++) {
      const kind = j === 0 ? "선금" : j === numMilestones - 1 ? "잔금" : "중도금"
      const milestoneAmount = Math.floor(amount / numMilestones)
      const dueDate = new Date(startDate)
      dueDate.setMonth(dueDate.getMonth() + j * 2)
      const paid = Math.random() > 0.4

      milestones.push({
        id: `milestone-${i}-${j}`,
        kind,
        dueDate,
        amount: milestoneAmount,
        paid,
        paidDate: paid ? new Date(dueDate.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000) : undefined,
        memo: paid ? "정상 입금" : undefined,
      })
    }

    const numProjectTypes = Math.floor(Math.random() * 2) + 1
    const projectTypes = projectTypeOptions.slice(0, numProjectTypes)
    const numDevModes = Math.floor(Math.random() * 2) + 1
    const devModes = devModeOptions.slice(0, numDevModes)

    contracts.push({
      id: `contract-${i + 1}`,
      salesOwnerId: salesOwner.id,
      pmOwnerId: pmOwner?.id,
      companyId: company.id,
      projectName: `${company.name} ${contractType} 프로젝트 ${i + 1}`,
      category: contractType,
      contractType,
      projectTypes,
      devModes,
      amount,
      depositDate: milestones[0].paidDate,
      startDate,
      expectedEndDate,
      actualEndDate: i < 5 ? expectedEndDate : undefined,
      notes: `${contractType} 계약`,
      milestones,
      createdAt: new Date("2024-01-01"),
      updatedAt: new Date("2024-01-01"),
    })
  }

  contracts.forEach((contract) => dataStore.addContract(contract, "seed"))

  // Seed Projects
  contracts.forEach((contract, i) => {
    if (i % 2 === 0) {
      // 50% of contracts have projects
      const numWorkItems = Math.floor(Math.random() * 8) + 2 // 2-10 work items
      const workItems = []

      for (let j = 0; j < numWorkItems; j++) {
        const assignee = allPeople[Math.floor(Math.random() * allPeople.length)]
        const start = new Date(contract.startDate!)
        start.setDate(start.getDate() + j * 7)
        const end = new Date(start)
        end.setDate(end.getDate() + Math.floor(Math.random() * 21) + 7) // 1-4 weeks

        workItems.push({
          id: `work-${i}-${j}`,
          assigneeId: assignee.id,
          role: assignee.role,
          title: `${assignee.role} 작업 ${j + 1}`,
          memo: `${contract.projectName} 관련 작업`,
          start,
          end,
          workloadPct: (Math.floor(Math.random() * 8) + 3) * 10, // 30-100%
          estimatedWorkAmount: (Math.floor(Math.random() * 7) + 3) * 10, // 30-100%
          estimatedWorkHours: 0, // Will be calculated
          estimatedCost: 0, // Will be calculated
          actuals: [],
        })
      }

      const project: Project = {
        id: `project-${i + 1}`,
        contractIds: [contract.id], // Changed from contractId to contractIds array
        name: contract.projectName,
        status: i < 5 ? "완료" : i < 15 ? "진행" : "계획",
        salesOwnerId: contract.salesOwnerId,
        pmOwnerId: contract.pmOwnerId,
        companyId: contract.companyId,
        category: contract.category,
        contractType: contract.contractType,
        projectTypes: contract.projectTypes,
        devModes: contract.devModes,
        amount: contract.amount,
        depositDate: contract.depositDate,
        startDate: contract.startDate,
        expectedEndDate: contract.expectedEndDate,
        actualEndDate: contract.actualEndDate,
        notes: contract.notes,
        milestones: contract.milestones,
        workItems,
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
      }

      dataStore.addProject(project, "seed")
    }
  })

  // Seed Time Entries
  const person1 = allPeople.find((p) => p.id === "person-1")
  if (person1) {
    const person1WorkItems = dataStore.projects.flatMap((p) =>
      (p.workItems || []).filter((wi) => wi.assigneeId === person1.id).map((wi) => ({ ...wi, projectId: p.id })),
    )

    // Add time entries for the last 7 days from October 29, 2025
    const baseDate = new Date(2025, 9, 29) // October 29, 2025
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const date = new Date(baseDate)
      date.setDate(date.getDate() - dayOffset)
      const dateStr = formatDate(date).split(" ")[0]

      // Get work items active on this date
      const activeWorkItems = person1WorkItems.filter((wi) => {
        const start = new Date(wi.start)
        const end = new Date(wi.end)
        return date >= start && date <= end
      })

      // Add time entries for active work items
      activeWorkItems.forEach((wi, idx) => {
        const expectedHours = (8 * wi.workloadPct) / 100
        const actualHours = expectedHours + (Math.random() - 0.5) * 2 // ±1 hour variation
        const isModified = Math.abs(actualHours - expectedHours) > 0.5

        const timeEntry: TimeEntry = {
          id: `time-${dayOffset}-${idx}`,
          workItemId: wi.id,
          projectId: wi.projectId,
          assigneeId: person1.id,
          date: dateStr,
          expectedHours,
          actualHours: Math.max(0, actualHours),
          isModified,
          status: "정상",
          createdAt: new Date(date),
          updatedAt: new Date(date),
        }

        dataStore.addTimeEntry(timeEntry, "seed")
      })

      // Add 1-2 random extra work entries
      if (Math.random() > 0.5) {
        const randomProject = dataStore.projects[Math.floor(Math.random() * dataStore.projects.length)]
        const extraWork: TimeEntry = {
          id: `time-extra-${dayOffset}`,
          workItemId: undefined,
          projectId: randomProject.id,
          assigneeId: person1.id,
          date: dateStr,
          description: `추가 작업 ${dayOffset + 1}`,
          expectedHours: 0,
          actualHours: Math.random() * 3 + 0.5, // 0.5-3.5 hours
          isModified: false,
          status: "추가됨",
          createdAt: new Date(date),
          updatedAt: new Date(date),
        }

        dataStore.addTimeEntry(extraWork, "seed")
      }
    }
  }

  console.log("[v0] Seed data loaded:", {
    companies: dataStore.companies.length,
    people: dataStore.people.length,
    contracts: dataStore.contracts.length,
    projects: dataStore.projects.length,
    timeEntries: dataStore.timeEntries.length,
    auditLogs: dataStore.auditLogs.length,
  })
}
