import swaggerJsdoc from "swagger-jsdoc"

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Litmers Admin API",
      version: "1.0.0",
      description: "API documentation for Litmers Admin System",
      contact: {
        name: "API Support",
      },
    },
    servers: [
      {
        url: "http://localhost:3000/api", // Will be overridden by /api/openapi.json route
        description: "API Server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Supabase JWT token",
        },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            error: {
              type: "string",
              description: "Error message",
            },
          },
        },
        ApprovalPayload: {
          type: "object",
          required: ["approvalId", "person"],
          properties: {
            approvalId: {
              type: "string",
              format: "uuid",
              description: "Approval request ID",
            },
            person: {
              type: "object",
              required: ["name", "role", "contractType", "active"],
              properties: {
                name: {
                  type: "string",
                  description: "Person name",
                },
                role: {
                  type: "string",
                  enum: ["PM", "Designer", "Dev", "No-code", "QA", "Sales"],
                  description: "Person role",
                },
                contractType: {
                  type: "string",
                  enum: ["정규직", "계약직", "프리랜서"],
                  description: "Contract type",
                },
                annualSalary: {
                  type: "number",
                  nullable: true,
                  description: "Annual salary",
                },
                skillStacks: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                  description: "Skill stacks",
                },
                active: {
                  type: "boolean",
                  description: "Active status",
                },
                permissions: {
                  type: "object",
                  properties: {
                    viewAllPersonalWork: { type: "boolean" },
                    accessProjectManagement: { type: "boolean" },
                    viewProjectCosts: { type: "boolean" },
                    accessCompanyManagement: { type: "boolean" },
                    accessPeopleManagement: { type: "boolean" },
                    accessAdminDashboard: { type: "boolean" },
                    accessSettings: { type: "boolean" },
                  },
                },
                notes: {
                  type: "string",
                  nullable: true,
                  description: "Additional notes",
                },
              },
            },
          },
        },
        RejectPayload: {
          type: "object",
          properties: {
            approvalId: {
              type: "string",
              format: "uuid",
              description: "Approval request ID",
            },
            reason: {
              type: "string",
              nullable: true,
              description: "Rejection reason (optional)",
            },
          },
        },
        ApprovalResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
            },
            personId: {
              type: "string",
              format: "uuid",
            },
          },
        },
        UserInfo: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            email: {
              type: "string",
            },
            fullName: {
              type: "string",
              nullable: true,
            },
            company: {
              type: "string",
              nullable: true,
            },
          },
        },
        Contact: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            name: {
              type: "string",
              description: "Contact name",
            },
            phone: {
              type: "string",
              nullable: true,
              description: "Contact phone number",
            },
            email: {
              type: "string",
              nullable: true,
              description: "Contact email address",
            },
            role: {
              type: "string",
              nullable: true,
              description: "Contact role or position (e.g., Manager, Director)",
            },
            notes: {
              type: "string",
              nullable: true,
              description: "Additional notes about the contact (supports long text)",
            },
            isPrimary: {
              type: "boolean",
              description: "Whether this is the primary contact",
            },
          },
          required: ["name", "isPrimary"],
        },
        Company: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            name: {
              type: "string",
              description: "Company name",
            },
            businessRegistrationNumber: {
              type: "string",
              nullable: true,
              description: "Business registration number",
            },
            address: {
              type: "string",
              nullable: true,
              description: "Company address",
            },
            website: {
              type: "string",
              nullable: true,
              description: "Company website URL",
            },
            notes: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
            contacts: {
              type: "array",
              items: {
                $ref: "#/components/schemas/Contact",
              },
              description: "Company contacts",
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
          required: ["id", "name", "contacts", "createdAt", "updatedAt"],
        },
        CompanyCreatePayload: {
          type: "object",
          required: ["name", "contacts"],
          properties: {
            name: {
              type: "string",
              description: "Company name",
            },
            businessRegistrationNumber: {
              type: "string",
              nullable: true,
              description: "Business registration number",
            },
            address: {
              type: "string",
              nullable: true,
              description: "Company address",
            },
            website: {
              type: "string",
              nullable: true,
              description: "Company website URL (must be valid URL if provided)",
            },
            notes: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
            contacts: {
              type: "array",
              minItems: 1,
              items: {
                $ref: "#/components/schemas/Contact",
              },
              description: "Company contacts (at least one required)",
            },
          },
        },
        CompanyUpdatePayload: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description: "Company name",
            },
            businessRegistrationNumber: {
              type: "string",
              nullable: true,
              description: "Business registration number",
            },
            address: {
              type: "string",
              nullable: true,
              description: "Company address",
            },
            website: {
              type: "string",
              nullable: true,
              description: "Company website URL (must be valid URL if provided)",
            },
            notes: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
            contacts: {
              type: "array",
              items: {
                $ref: "#/components/schemas/Contact",
              },
              description: "Company contacts",
            },
          },
        },
        CompaniesListResponse: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                $ref: "#/components/schemas/Company",
              },
            },
            nextCursor: {
              type: "string",
              nullable: true,
              description: "Cursor for pagination",
            },
          },
        },
        SuccessResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
            },
          },
        },
        Settings: {
          type: "object",
          properties: {
            projectTypes: {
              type: "array",
              items: {
                type: "string",
              },
              description: "List of project types",
            },
            devModes: {
              type: "array",
              items: {
                type: "string",
              },
              description: "List of development modes",
            },
            tags: {
              type: "array",
              items: {
                type: "string",
              },
              description: "List of tags",
            },
            workHoursPerDay: {
              type: "number",
              minimum: 1,
              maximum: 24,
              description: "Daily work hours",
            },
            workDaysByMonth: {
              type: "object",
              additionalProperties: {
              type: "array",
              items: {
                type: "string",
                format: "date",
              },
            },
              description: "Monthly work days: {\"YYYY-MM\": [\"YYYY-MM-DD\", ...]}",
          },
          },
          required: ["projectTypes", "devModes", "tags", "workHoursPerDay", "workDaysByMonth"],
        },
        SettingsUpdatePayload: {
          type: "object",
          properties: {
            projectTypes: {
              type: "array",
              items: {
                type: "string",
              },
              description: "List of project types",
            },
            devModes: {
              type: "array",
              items: {
                type: "string",
              },
              description: "List of development modes",
            },
            tags: {
              type: "array",
              items: {
                type: "string",
              },
              description: "List of tags",
            },
            workHoursPerDay: {
              type: "number",
              minimum: 1,
              maximum: 24,
              description: "Daily work hours",
            },
            workDaysByMonth: {
              type: "object",
              additionalProperties: {
              type: "array",
              items: {
                type: "string",
                format: "date",
              },
              },
              description: "Monthly work days: {\"YYYY-MM\": [\"YYYY-MM-DD\", ...]}",
            },
          },
        },
        Milestone: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
              description: "Milestone ID",
            },
            contract_id: {
              type: "string",
              format: "uuid",
              description: "Contract ID this milestone belongs to",
            },
            kind: {
              type: "string",
              enum: ["선금", "중도금", "잔금"],
              description: "Milestone type",
            },
            due_date: {
              type: "string",
              format: "date",
              description: "Expected payment date",
            },
            amount: {
              type: "number",
              minimum: 0,
              description: "Payment amount",
            },
            paid: {
              type: "boolean",
              description: "Whether payment has been completed",
            },
            paid_date: {
              type: "string",
              format: "date",
              nullable: true,
              description: "Actual payment date",
            },
            memo: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
            created_at: {
              type: "string",
              format: "date-time",
              description: "Creation timestamp",
            },
            updated_at: {
              type: "string",
              format: "date-time",
              description: "Last update timestamp",
            },
          },
          required: ["id", "contract_id", "kind", "due_date", "amount", "paid", "created_at", "updated_at"],
        },
        MilestoneCreatePayload: {
          type: "object",
          required: ["contractId", "kind", "amount"],
          properties: {
            contractId: {
              type: "string",
              format: "uuid",
              description: "Contract ID this milestone belongs to",
            },
            kind: {
              type: "string",
              enum: ["선금", "중도금", "잔금"],
              description: "Milestone type",
            },
            amount: {
              type: "number",
              minimum: 0,
              description: "Payment amount",
            },
            dueDate: {
              type: "string",
              format: "date",
              description: "Expected payment date (ISO 8601 format)",
            },
            paid: {
              type: "boolean",
              default: false,
              description: "Whether payment has been completed",
            },
            paidDate: {
              type: "string",
              format: "date",
              nullable: true,
              description: "Actual payment date (ISO 8601 format)",
            },
            memo: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
          },
        },
        MilestoneUpdatePayload: {
          type: "object",
          properties: {
            kind: {
              type: "string",
              enum: ["선금", "중도금", "잔금"],
              description: "Milestone type",
            },
            amount: {
              type: "number",
              minimum: 0,
              description: "Payment amount",
            },
            dueDate: {
              type: "string",
              format: "date",
              description: "Expected payment date (ISO 8601 format)",
            },
            paid: {
              type: "boolean",
              description: "Whether payment has been completed",
            },
            paidDate: {
              type: "string",
              format: "date",
              nullable: true,
              description: "Actual payment date (ISO 8601 format)",
            },
            memo: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
          },
        },
        WorkItem: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
              description: "Work item ID",
            },
            project_id: {
              type: "string",
              format: "uuid",
              description: "Project ID this work item belongs to",
            },
            assignee_id: {
              type: "string",
              format: "uuid",
              description: "Person ID assigned to this work item",
            },
            role: {
              type: "string",
              enum: ["PM", "Designer", "Dev", "No-code", "QA"],
              description: "Role for this work item",
            },
            title: {
              type: "string",
              description: "Work item title",
            },
            memo: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
            start_date: {
              type: "string",
              format: "date",
              description: "Start date",
            },
            end_date: {
              type: "string",
              format: "date",
              description: "End date",
            },
            workload_pct: {
              type: "number",
              minimum: 0,
              maximum: 100,
              description: "Workload percentage (0-100)",
            },
            status: {
              type: "string",
              enum: ["예정됨", "진행중", "완료됨", "지연됨"],
              description: "Work item status",
            },
            estimated_work_amount: {
              type: "number",
              nullable: true,
              description: "Estimated work amount",
            },
            estimated_work_hours: {
              type: "number",
              nullable: true,
              description: "Estimated work hours",
            },
            estimated_cost: {
              type: "number",
              nullable: true,
              description: "Estimated cost",
            },
          },
          required: ["id", "project_id", "assignee_id", "role", "title", "start_date", "end_date", "workload_pct", "status"],
        },
        WorkItemCreatePayload: {
          type: "object",
          required: ["projectId", "assigneeId", "role", "title", "start", "end", "workloadPct"],
          properties: {
            projectId: {
              type: "string",
              format: "uuid",
              description: "Project ID this work item belongs to",
            },
            assigneeId: {
              type: "string",
              format: "uuid",
              description: "Person ID assigned to this work item",
            },
            role: {
              type: "string",
              enum: ["PM", "Designer", "Dev", "No-code", "QA"],
              description: "Role for this work item",
            },
            title: {
              type: "string",
              description: "Work item title",
            },
            memo: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
            start: {
              type: "string",
              format: "date",
              description: "Start date (ISO 8601 format)",
            },
            end: {
              type: "string",
              format: "date",
              description: "End date (ISO 8601 format)",
            },
            workloadPct: {
              type: "number",
              minimum: 0,
              maximum: 100,
              description: "Workload percentage (0-100)",
            },
            status: {
              type: "string",
              enum: ["예정됨", "진행중", "완료됨", "지연됨"],
              default: "예정됨",
              description: "Work item status",
            },
            estimatedWorkAmount: {
              type: "number",
              nullable: true,
              description: "Estimated work amount",
            },
            estimatedWorkHours: {
              type: "number",
              nullable: true,
              description: "Estimated work hours",
            },
            estimatedCost: {
              type: "number",
              nullable: true,
              description: "Estimated cost",
            },
          },
        },
        WorkItemUpdatePayload: {
          type: "object",
          properties: {
            assigneeId: {
              type: "string",
              format: "uuid",
              description: "Person ID assigned to this work item",
            },
            role: {
              type: "string",
              enum: ["PM", "Designer", "Dev", "No-code", "QA"],
              description: "Role for this work item",
            },
            title: {
              type: "string",
              description: "Work item title",
            },
            memo: {
              type: "string",
              nullable: true,
              description: "Additional notes",
            },
            start: {
              type: "string",
              format: "date",
              description: "Start date (ISO 8601 format)",
            },
            end: {
              type: "string",
              format: "date",
              description: "End date (ISO 8601 format)",
            },
            workloadPct: {
              type: "number",
              minimum: 0,
              maximum: 100,
              description: "Workload percentage (0-100)",
            },
            status: {
              type: "string",
              enum: ["예정됨", "진행중", "완료됨", "지연됨"],
              description: "Work item status",
            },
            estimatedWorkAmount: {
              type: "number",
              nullable: true,
              description: "Estimated work amount",
            },
            estimatedWorkHours: {
              type: "number",
              nullable: true,
              description: "Estimated work hours",
            },
            estimatedCost: {
              type: "number",
              nullable: true,
              description: "Estimated cost",
            },
          },
        },
      },
    },
    paths: {
      "/milestones": {
        get: {
          tags: ["Milestones"],
          summary: "Get milestones by contract",
          description: "Retrieve all milestones for a specific contract",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "contractId",
              in: "query",
              required: true,
              schema: {
                type: "string",
                format: "uuid",
              },
              description: "Contract ID to filter milestones",
            },
          ],
          responses: {
            "200": {
              description: "List of milestones",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: {
                      $ref: "#/components/schemas/Milestone",
                    },
                  },
                },
              },
            },
            "400": {
              description: "Bad request - contractId parameter is required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "401": {
              description: "Unauthorized",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "403": {
              description: "Forbidden - Project management access required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
          },
        },
        post: {
          tags: ["Milestones"],
          summary: "Create a new milestone",
          description: "Create a new milestone for a contract. The contract amount will be automatically updated.",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/MilestoneCreatePayload",
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Milestone created successfully",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Milestone",
                  },
                },
              },
            },
            "400": {
              description: "Bad request - Invalid input",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "401": {
              description: "Unauthorized",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "403": {
              description: "Forbidden - Project management access required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
          },
        },
      },
      "/milestones/{id}": {
        put: {
          tags: ["Milestones"],
          summary: "Update a milestone",
          description: "Update an existing milestone. The contract amount will be automatically updated.",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: {
                type: "string",
                format: "uuid",
              },
              description: "Milestone ID",
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/MilestoneUpdatePayload",
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Milestone updated successfully",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Milestone",
                  },
                },
              },
            },
            "400": {
              description: "Bad request - Invalid input",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "401": {
              description: "Unauthorized",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "403": {
              description: "Forbidden - Project management access required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "404": {
              description: "Milestone not found",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
          },
        },
        delete: {
          tags: ["Milestones"],
          summary: "Delete a milestone",
          description: "Delete a milestone. The contract amount will be automatically updated.",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: {
                type: "string",
                format: "uuid",
              },
              description: "Milestone ID",
            },
          ],
          responses: {
            "200": {
              description: "Milestone deleted successfully",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/SuccessResponse",
                  },
                },
              },
            },
            "401": {
              description: "Unauthorized",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "403": {
              description: "Forbidden - Project management access required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "404": {
              description: "Milestone not found",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
          },
        },
      },
      "/work-items": {
        get: {
          tags: ["Work Items"],
          summary: "Get work items by project or assignee",
          description: "Retrieve all work items for a specific project or assignee",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "projectId",
              in: "query",
              required: false,
              schema: {
                type: "string",
                format: "uuid",
              },
              description: "Project ID to filter work items",
            },
            {
              name: "assigneeId",
              in: "query",
              required: false,
              schema: {
                type: "string",
                format: "uuid",
              },
              description: "Assignee ID to filter work items",
            },
          ],
          responses: {
            "200": {
              description: "List of work items",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: {
                      $ref: "#/components/schemas/WorkItem",
                    },
                  },
                },
              },
            },
            "400": {
              description: "Bad request - projectId or assigneeId parameter is required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "401": {
              description: "Unauthorized",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "403": {
              description: "Forbidden - Project management access required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
          },
        },
        post: {
          tags: ["Work Items"],
          summary: "Create a new work item",
          description: "Create a new work item for a project. Validates workload percentage to ensure no person exceeds 100% allocation.",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/WorkItemCreatePayload",
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Work item created successfully",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/WorkItem",
                  },
                },
              },
            },
            "400": {
              description: "Bad request - Invalid input or workload exceeds 100%",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "401": {
              description: "Unauthorized",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "403": {
              description: "Forbidden - Project management access required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
          },
        },
      },
      "/work-items/{id}": {
        put: {
          tags: ["Work Items"],
          summary: "Update a work item",
          description: "Update an existing work item. Validates workload percentage to ensure no person exceeds 100% allocation.",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: {
                type: "string",
                format: "uuid",
              },
              description: "Work item ID",
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/WorkItemUpdatePayload",
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Work item updated successfully",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/WorkItem",
                  },
                },
              },
            },
            "400": {
              description: "Bad request - Invalid input or workload exceeds 100%",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "401": {
              description: "Unauthorized",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "403": {
              description: "Forbidden - Project management access required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "404": {
              description: "Work item not found",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
          },
        },
        delete: {
          tags: ["Work Items"],
          summary: "Delete a work item",
          description: "Delete a work item from a project",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: {
                type: "string",
                format: "uuid",
              },
              description: "Work item ID",
            },
          ],
          responses: {
            "200": {
              description: "Work item deleted successfully",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/SuccessResponse",
                  },
                },
              },
            },
            "401": {
              description: "Unauthorized",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "403": {
              description: "Forbidden - Project management access required",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "404": {
              description: "Work item not found",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
            "500": {
              description: "Internal server error",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/Error",
                  },
                },
              },
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ["./app/api/**/*.ts"], // Path to the API files
}

export const swaggerSpec = swaggerJsdoc(options)

