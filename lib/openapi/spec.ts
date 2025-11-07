import type { OpenAPIV3 } from 'openapi-types';

const sharedResponses: Record<string, OpenAPIV3.ResponseObject> = {
  BadRequest: {
    description: '입력값 오류',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  UnauthorizedError: {
    description: '인증 실패',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
  NotFound: {
    description: '리소스를 찾을 수 없음',
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/ErrorResponse' },
      },
    },
  },
};

export const openApiSpec: OpenAPIV3.Document = {
  openapi: '3.0.3',
  info: {
    title: 'Litmers Admin API',
    version: '0.1.0',
    description:
      'Internal API surface for the Litmers admin dashboard. All endpoints require a Supabase auth bearer token unless noted otherwise.',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local development server (npm run dev)',
    },
  ],
  security: [
    {
      bearerAuth: [],
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Company: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          notes: { type: 'string', nullable: true },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
        required: ['id', 'name', 'created_at', 'updated_at'],
      },
      CompanyCreateInput: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          notes: { type: 'string', nullable: true },
        },
        required: ['name'],
      },
      CompanyUpdateInput: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          notes: { type: 'string', nullable: true },
        },
        additionalProperties: false,
      },
      CompanyContact: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          company_id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          phone: { type: 'string', nullable: true },
          email: { type: 'string', nullable: true },
          is_primary: { type: 'boolean' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
        required: ['id', 'company_id', 'name', 'is_primary', 'created_at', 'updated_at'],
      },
      CompanyContactCreateInput: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          phone: { type: 'string', nullable: true },
          email: { type: 'string', nullable: true },
          isPrimary: { type: 'boolean' },
        },
        required: ['name'],
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              message: { type: 'string' },
              details: {},
            },
            required: ['message'],
          },
        },
        required: ['error'],
      },
      SuccessFlag: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
        },
        required: ['success'],
      },
      Person: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: {
            type: 'string',
            enum: ['PM', 'Designer', 'Dev', 'No-code', 'QA', 'Sales'],
            nullable: true 
          },
          contract_type: {
            type: 'string',
            enum: ['정규직', '계약직', '프리랜서'],
            nullable: true 
          },
          annual_salary: { type: 'number' , nullable: true },
          skill_stacks: { type: 'array', items: { type: 'string' }, nullable: true },
          active: { type: 'boolean' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
        required: ['id', 'name', 'email', 'role', 'contract_type', 'active', 'created_at', 'updated_at'],
      },
      PersonCreateInput: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: {
            type: 'string',
            enum: ['PM', 'Designer', 'Dev', 'No-code', 'QA', 'Sales'],
          },
          contractType: {
            type: 'string',
            enum: ['정규직', '계약직', '프리랜서'],
          },
          annualSalary: { type: 'number', nullable: true },
          skillStacks: { type: 'array', items: { type: 'string' } },
          active: { type: 'boolean' },
        },
        required: ['name', 'email', 'role', 'contractType'],
      },
      PersonUpdateInput: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: {
            type: 'string',
            enum: ['PM', 'Designer', 'Dev', 'No-code', 'QA', 'Sales'],
          },
          contractType: {
            type: 'string',
            enum: ['정규직', '계약직', '프리랜서'],
          },
          annualSalary: { type: 'number', nullable: true },
          skillStacks: { type: 'array', items: { type: 'string' } },
          active: { type: 'boolean' },
        },
        additionalProperties: false,
      },
      PersonPermissions: {
        type: 'object',
        properties: {
          personalWorkAccess: { type: 'boolean' },
          projectMenuAccess: { type: 'boolean' },
          projectCostAccess: { type: 'boolean' },
          clientMenuAccess: { type: 'boolean' },
          workforceMenuAccess: { type: 'boolean' },
          managerDashboardAccess: { type: 'boolean' },
          settingsMenuAccess: { type: 'boolean' },
        },
        required: [
          'personalWorkAccess',
          'projectMenuAccess',
          'projectCostAccess',
          'clientMenuAccess',
          'workforceMenuAccess',
          'managerDashboardAccess',
          'settingsMenuAccess',
        ],
      },
      PersonPermissionsUpdateInput: {
        type: 'object',
        properties: {
          personalWorkAccess: { type: 'boolean' },
          projectMenuAccess: { type: 'boolean' },
          projectCostAccess: { type: 'boolean' },
          clientMenuAccess: { type: 'boolean' },
          workforceMenuAccess: { type: 'boolean' },
          managerDashboardAccess: { type: 'boolean' },
          settingsMenuAccess: { type: 'boolean' },
        },
        additionalProperties: false,
      },
      Contract: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          companyId: { type: 'string', format: 'uuid' },
          salesOwnerId: { type: 'string', format: 'uuid' },
          pmOwnerId: { type: 'string', format: 'uuid', nullable: true },
          projectName: { type: 'string' },
          category: { type: 'string', nullable: true },
          contractType: {
            type: 'string',
            enum: ['구독제', '턴키', '유지보수', 'POC'],
          },
          projectTypes: { type: 'array', items: { type: 'string' } },
          devModes: { type: 'array', items: { type: 'string' } },
          amount: { type: 'number' },
          depositDate: { type: 'string', nullable: true },
          startDate: { type: 'string', nullable: true },
          expectedEndDate: { type: 'string', nullable: true },
          actualEndDate: { type: 'string', nullable: true },
          status: { type: 'string', nullable: true },
          notes: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
        required: [
          'id',
          'companyId',
          'salesOwnerId',
          'projectName',
          'contractType',
          'amount',
          'createdAt',
          'updatedAt',
        ],
      },
      ContractCreateInput: {
        type: 'object',
        properties: {
          companyId: { type: 'string', format: 'uuid' },
          salesOwnerId: { type: 'string', format: 'uuid' },
          pmOwnerId: { type: 'string', format: 'uuid', nullable: true },
          projectName: { type: 'string' },
          category: { type: 'string', nullable: true },
          contractType: {
            type: 'string',
            enum: ['구독제', '턴키', '유지보수', 'POC'],
          },
          projectTypes: { type: 'array', items: { type: 'string' } },
          devModes: { type: 'array', items: { type: 'string' } },
          amount: { type: 'number' },
          depositDate: { type: 'string', nullable: true },
          startDate: { type: 'string', nullable: true },
          expectedEndDate: { type: 'string', nullable: true },
          actualEndDate: { type: 'string', nullable: true },
          notes: { type: 'string', nullable: true },
          status: { type: 'string', nullable: true },
        },
        required: ['companyId', 'salesOwnerId', 'projectName', 'contractType', 'amount'],
      },
      ContractUpdateInput: {
        type: 'object',
        properties: {
          companyId: { type: 'string', format: 'uuid' },
          salesOwnerId: { type: 'string', format: 'uuid' },
          pmOwnerId: { type: 'string', format: 'uuid', nullable: true },
          projectName: { type: 'string' },
          category: { type: 'string', nullable: true },
          contractType: {
            type: 'string',
            enum: ['구독제', '턴키', '유지보수', 'POC'],
          },
          projectTypes: { type: 'array', items: { type: 'string' } },
          devModes: { type: 'array', items: { type: 'string' } },
          amount: { type: 'number' },
          depositDate: { type: 'string', nullable: true },
          startDate: { type: 'string', nullable: true },
          expectedEndDate: { type: 'string', nullable: true },
          actualEndDate: { type: 'string', nullable: true },
          notes: { type: 'string', nullable: true },
          status: { type: 'string', nullable: true },
        },
        additionalProperties: false,
      },
      Milestone: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          contractId: { type: 'string', format: 'uuid' },
          kind: {
            type: 'string',
            enum: ['선금', '중도금', '잔금'],
          },
          dueDate: { type: 'string' },
          amount: { type: 'number' },
          paid: { type: 'boolean' },
          paidDate: { type: 'string', nullable: true },
          memo: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
        required: ['id', 'contractId', 'kind', 'dueDate', 'amount', 'paid', 'createdAt', 'updatedAt'],
      },
      MilestoneCreateInput: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: ['선금', '중도금', '잔금'],
          },
          dueDate: { type: 'string' },
          amount: { type: 'number' },
          paid: { type: 'boolean' },
          paidDate: { type: 'string', nullable: true },
          memo: { type: 'string', nullable: true },
        },
        required: ['kind', 'dueDate', 'amount'],
      },
      MilestoneUpdateInput: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: ['선금', '중도금', '잔금'],
          },
          dueDate: { type: 'string' },
          amount: { type: 'number' },
          paid: { type: 'boolean' },
          paidDate: { type: 'string', nullable: true },
          memo: { type: 'string', nullable: true },
        },
        additionalProperties: false,
      },
      Settings: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          project_types: { type: 'array', items: { type: 'string' } },
          dev_modes: { type: 'array', items: { type: 'string' } },
          tags: { type: 'array', items: { type: 'string' }, nullable: true },
          work_hours_per_day: { type: 'integer', minimum: 0 },
          work_days_this_month: {
            type: 'array',
            items: { type: 'string', format: 'date' },
          },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
        required: [
          'id',
          'project_types',
          'dev_modes',
          'work_hours_per_day',
          'work_days_this_month',
          'created_at',
          'updated_at',
        ],
      },
      SettingsUpdateInput: {
        type: 'object',
        properties: {
          projectTypes: { type: 'array', items: { type: 'string' } },
          devModes: { type: 'array', items: { type: 'string' } },
          tags: { type: 'array', items: { type: 'string' } },
          workHoursPerDay: { type: 'integer', minimum: 0 },
          workDaysThisMonth: {
            type: 'array',
            items: { type: 'string', format: 'date' },
          },
        },
        additionalProperties: false,
      },
      AuditLog: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          entity_type: { type: 'string' },
          entity_id: { type: 'string' },
          action: { type: 'string' },
          actor: { type: 'string' },
          at: { type: 'string', format: 'date-time' },
          diff: {},
          message: { type: 'string', nullable: true },
        },
        required: ['id', 'entity_type', 'entity_id', 'action', 'actor', 'at'],
      },
      Project: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          contractId: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          status: {
            type: 'string',
            enum: ['계획', '진행', '완료', '보류', 'archived'],
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
        required: ['id', 'contractId', 'name', 'status', 'createdAt', 'updatedAt'],
      },
      ProjectCreateInput: {
        type: 'object',
        properties: {
          contractId: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          status: {
            type: 'string',
            enum: ['계획', '진행', '완료', '보류', 'archived'],
          },
        },
        required: ['contractId', 'name'],
      },
      ProjectUpdateInput: {
        type: 'object',
        properties: {
          contractId: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          status: {
            type: 'string',
            enum: ['계획', '진행', '완료', '보류', 'archived'],
          },
        },
        additionalProperties: false,
      },
      WorkItem: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          projectId: { type: 'string', format: 'uuid' },
          assigneeId: { type: 'string', format: 'uuid' },
          role: {
            type: 'string',
            enum: ['PM', 'Designer', 'Dev', 'No-code', 'QA'],
          },
          title: { type: 'string' },
          memo: { type: 'string', nullable: true },
          startDate: { type: 'string', nullable: true },
          endDate: { type: 'string', nullable: true },
          workloadPct: { type: 'number', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
        required: ['id', 'projectId', 'assigneeId', 'role', 'title', 'createdAt', 'updatedAt'],
      },
      WorkItemCreateInput: {
        type: 'object',
        properties: {
          assigneeId: { type: 'string', format: 'uuid' },
          role: {
            type: 'string',
            enum: ['PM', 'Designer', 'Dev', 'No-code', 'QA'],
          },
          title: { type: 'string' },
          memo: { type: 'string', nullable: true },
          startDate: { type: 'string', nullable: true },
          endDate: { type: 'string', nullable: true },
          workloadPct: { type: 'number', nullable: true },
        },
        required: ['assigneeId', 'role', 'title'],
      },
      WorkItemUpdateInput: {
        type: 'object',
        properties: {
          assigneeId: { type: 'string', format: 'uuid' },
          role: {
            type: 'string',
            enum: ['PM', 'Designer', 'Dev', 'No-code', 'QA'],
          },
          title: { type: 'string' },
          memo: { type: 'string', nullable: true },
          startDate: { type: 'string', nullable: true },
          endDate: { type: 'string', nullable: true },
          workloadPct: { type: 'number', nullable: true },
        },
        additionalProperties: false,
      },
    },
    responses: sharedResponses,
  },
  paths: {
    '/api/auth/profile': {
      get: {
        summary: '현재 로그인한 사용자 세션 확인',
        tags: ['Auth'],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'object',
                      properties: {
                        user: {
                          type: 'object',
                          properties: {
                            id: { type: 'string' },
                            email: { type: 'string', nullable: true },
                            lastSignInAt: { type: 'string', nullable: true },
                          },
                          required: ['id'],
                        },
                        profile: {
                          type: 'object',
                          properties: {
                            id: { type: 'string' },
                            role: { type: 'string', enum: ['admin', 'manager', 'member'] },
                            email: { type: 'string', nullable: true },
                            fullName: { type: 'string', nullable: true },
                            personId: { type: 'string', nullable: true },
                          },
                          required: ['id', 'role'],
                        },
                      },
                      required: ['user', 'profile'],
                    },
                  },
                  required: ['data'],
                },
              },
            },
          },
          401: { $ref: '#/components/responses/UnauthorizedError' },
        },
      },
    },
    '/api/companies': {
      get: {
        summary: '회사 목록 조회',
        tags: ['Companies'],
        parameters: [
          {
            name: 'search',
            in: 'query',
            schema: { type: 'string' },
            description: '회사명 부분 일치 검색',
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100 },
            description: '한 번에 가져올 레코드 수 (기본 50)',
          },
          {
            name: 'offset',
            in: 'query',
            schema: { type: 'integer', minimum: 0 },
            description: '페이지 offset',
          },
        ],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Company' },
                    },
                    pagination: {
                      type: 'object',
                      properties: {
                        total: { type: 'integer' },
                        limit: { type: 'integer' },
                        offset: { type: 'integer' },
                      },
                      required: ['total', 'limit', 'offset'],
                    },
                  },
                  required: ['data', 'pagination'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
      post: {
        summary: '새 회사 등록',
        tags: ['Companies'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CompanyCreateInput' },
            },
          },
        },
        responses: {
          201: {
            description: '생성됨',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Company' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
    '/api/companies/{companyId}': {
      parameters: [
        {
          name: 'companyId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      get: {
        summary: '회사 상세 조회',
        tags: ['Companies'],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      allOf: [
                        { $ref: '#/components/schemas/Company' },
                        {
                          type: 'object',
                          properties: {
                            company_contacts: {
                              type: 'array',
                              items: { $ref: '#/components/schemas/CompanyContact' },
                            },
                          },
                        },
                      ],
                    },
                  },
                  required: ['data'],
                },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        summary: '회사 정보 수정',
        tags: ['Companies'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CompanyUpdateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '수정된 회사',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Company' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        summary: '회사 삭제',
        tags: ['Companies'],
        responses: {
          200: {
            description: '삭제 성공',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessFlag' },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/companies/{companyId}/contacts': {
      parameters: [
        {
          name: 'companyId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      get: {
        summary: '회사 담당자 목록 조회',
        tags: ['Company Contacts'],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/CompanyContact' },
                    },
                  },
                  required: ['data'],
                },
              },
            },
          },
        },
      },
      post: {
        summary: '회사 담당자 추가',
        tags: ['Company Contacts'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CompanyContactCreateInput' },
            },
          },
        },
        responses: {
          201: {
            description: '생성된 담당자',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/CompanyContact' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
    '/api/companies/{companyId}/contacts/{contactId}': {
      parameters: [
        {
          name: 'companyId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'contactId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      put: {
        summary: '회사 담당자 수정',
        tags: ['Company Contacts'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CompanyContactCreateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '수정된 담당자',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/CompanyContact' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        summary: '회사 담당자 삭제',
        tags: ['Company Contacts'],
        responses: {
          200: {
            description: '삭제 성공',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessFlag' },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/people': {
      get: {
        summary: '인력 목록 조회',
        tags: ['People'],
        parameters: [
          {
            name: 'role',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['PM', 'Designer', 'Dev', 'No-code', 'QA', 'Sales'],
            },
            description: '특정 역할로 필터링',
          },
          {
            name: 'active',
            in: 'query',
            schema: { type: 'boolean' },
            description: '활성 상태 필터 (true/false)',
          },
          {
            name: 'search',
            in: 'query',
            schema: { type: 'string' },
            description: '이름 부분 검색',
          },
        ],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Person' },
                    },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
      post: {
        summary: '새 인력 등록',
        tags: ['People'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PersonCreateInput' },
            },
          },
        },
        responses: {
          201: {
            description: '생성된 인력',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Person' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
    '/api/people/{personId}': {
      parameters: [
        {
          name: 'personId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      get: {
        summary: '인력 상세 조회',
        tags: ['People'],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Person' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        summary: '인력 정보 수정',
        tags: ['People'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PersonUpdateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '수정된 인력',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Person' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        summary: '인력 비활성화',
        tags: ['People'],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessFlag' },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/people/{personId}/permissions': {
      parameters: [
        {
          name: 'personId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      post: {
        summary: '인력 권한 초기 생성',
        tags: ['People'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PersonPermissions' },
            },
          },
        },
        responses: {
          201: {
            description: '생성된 권한',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'object',
                      properties: {
                        permissions: {
                          $ref: '#/components/schemas/PersonPermissions',
                        },
                      },
                      required: ['permissions'],
                    },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        summary: '인력 권한 토글 업데이트',
        tags: ['People'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PersonPermissionsUpdateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '갱신된 권한',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'object',
                      properties: {
                        permissions: {
                          $ref: '#/components/schemas/PersonPermissions',
                        },
                      },
                      required: ['permissions'],
                    },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/contracts': {
      get: {
        summary: '계약 목록 조회',
        tags: ['Contracts'],
        parameters: [
          { name: 'companyId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'salesOwnerId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'pmOwnerId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'startDateFrom', in: 'query', schema: { type: 'string' } },
          { name: 'endDateTo', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Contract' } },
                    pagination: {
                      type: 'object',
                      properties: {
                        total: { type: 'integer' },
                        limit: { type: 'integer' },
                        offset: { type: 'integer' },
                      },
                      required: ['total', 'limit', 'offset'],
                    },
                  },
                  required: ['data', 'pagination'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
      post: {
        summary: '새 계약 등록',
        tags: ['Contracts'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ContractCreateInput' },
            },
          },
        },
        responses: {
          201: {
            description: '생성된 계약',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Contract' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
    '/api/contracts/{contractId}': {
      parameters: [
        {
          name: 'contractId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      get: {
        summary: '계약 상세 조회',
        tags: ['Contracts'],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      allOf: [
                        { $ref: '#/components/schemas/Contract' },
                        {
                          type: 'object',
                          properties: {
                            milestones: {
                              type: 'array',
                              items: { $ref: '#/components/schemas/Milestone' },
                            },
                          },
                          required: ['milestones'],
                        },
                      ],
                    },
                  },
                  required: ['data'],
                },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        summary: '계약 정보 수정',
        tags: ['Contracts'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ContractUpdateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '수정된 계약',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Contract' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        summary: '계약 삭제',
        tags: ['Contracts'],
        responses: {
          200: {
            description: '삭제 성공',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessFlag' },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/contracts/{contractId}/milestones': {
      parameters: [
        {
          name: 'contractId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      post: {
        summary: '계약 마일스톤 추가',
        tags: ['Contracts'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/MilestoneCreateInput' },
            },
          },
        },
        responses: {
          201: {
            description: '생성된 마일스톤',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Milestone' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
    '/api/contracts/{contractId}/milestones/{milestoneId}': {
      parameters: [
        {
          name: 'contractId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'milestoneId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      put: {
        summary: '마일스톤 수정',
        tags: ['Contracts'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/MilestoneUpdateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '수정된 마일스톤',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Milestone' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        summary: '마일스톤 삭제',
        tags: ['Contracts'],
        responses: {
          200: {
            description: '삭제 성공',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessFlag' },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/projects': {
      get: {
        summary: '프로젝트 목록 조회',
        tags: ['Projects'],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'contractId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'assigneeId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Project' } },
                    pagination: {
                      type: 'object',
                      properties: {
                        total: { type: 'integer' },
                        limit: { type: 'integer' },
                        offset: { type: 'integer' },
                      },
                      required: ['total', 'limit', 'offset'],
                    },
                  },
                  required: ['data', 'pagination'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
      post: {
        summary: '새 프로젝트 생성',
        tags: ['Projects'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ProjectCreateInput' },
            },
          },
        },
        responses: {
          201: {
            description: '생성된 프로젝트',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Project' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
    '/api/projects/{projectId}': {
      parameters: [
        {
          name: 'projectId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      get: {
        summary: '프로젝트 상세 조회',
        tags: ['Projects'],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      allOf: [
                        { $ref: '#/components/schemas/Project' },
                        {
                          type: 'object',
                          properties: {
                            workItems: {
                              type: 'array',
                              items: { $ref: '#/components/schemas/WorkItem' },
                            },
                          },
                          required: ['workItems'],
                        },
                      ],
                    },
                  },
                  required: ['data'],
                },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        summary: '프로젝트 정보 수정',
        tags: ['Projects'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ProjectUpdateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '수정된 프로젝트',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Project' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        summary: '프로젝트 삭제',
        tags: ['Projects'],
        responses: {
          200: {
            description: '삭제 성공',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessFlag' },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/projects/{projectId}/work-items': {
      parameters: [
        {
          name: 'projectId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      post: {
        summary: '프로젝트에 작업 배정',
        tags: ['Projects'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/WorkItemCreateInput' },
            },
          },
        },
        responses: {
          201: {
            description: '생성된 작업',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/WorkItem' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
    '/api/projects/{projectId}/work-items/{workItemId}': {
      parameters: [
        {
          name: 'projectId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'workItemId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      put: {
        summary: '작업 배정 수정',
        tags: ['Projects'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/WorkItemUpdateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '수정된 작업',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/WorkItem' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
      delete: {
        summary: '작업 배정 삭제',
        tags: ['Projects'],
        responses: {
          200: {
            description: '삭제 성공',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessFlag' },
              },
            },
          },
          404: { $ref: '#/components/responses/NotFound' },
        },
      },
    },
    '/api/settings': {
      get: {
        summary: '환경 설정 조회',
        tags: ['Settings'],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Settings' },
                  },
                  required: ['data'],
                },
              },
            },
          },
        },
      },
      put: {
        summary: '환경 설정 수정',
        tags: ['Settings'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/SettingsUpdateInput' },
            },
          },
        },
        responses: {
          200: {
            description: '수정된 설정',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { $ref: '#/components/schemas/Settings' },
                  },
                  required: ['data'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
    '/api/audit-logs': {
      get: {
        summary: '감사 로그 조회',
        tags: ['Audit Logs'],
        parameters: [
          { name: 'entityType', in: 'query', schema: { type: 'string' } },
          { name: 'entityId', in: 'query', schema: { type: 'string' } },
          { name: 'action', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0 } },
        ],
        responses: {
          200: {
            description: '성공',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/AuditLog' } },
                    pagination: {
                      type: 'object',
                      properties: {
                        total: { type: 'integer' },
                        limit: { type: 'integer' },
                        offset: { type: 'integer' },
                      },
                      required: ['total', 'limit', 'offset'],
                    },
                  },
                  required: ['data', 'pagination'],
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
        },
      },
    },
  },
};
