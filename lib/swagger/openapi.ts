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
            workDaysThisMonth: {
              type: "array",
              items: {
                type: "string",
                format: "date",
              },
              description: "Array of work days in YYYY-MM-DD format",
            },
          },
          required: ["projectTypes", "devModes", "tags", "workHoursPerDay", "workDaysThisMonth"],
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
            workDaysThisMonth: {
              type: "array",
              items: {
                type: "string",
                format: "date",
              },
              description: "Array of work days in YYYY-MM-DD format",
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

