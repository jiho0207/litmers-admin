import { z } from 'zod';

export const personIdParamSchema = z.object({
  personId: z.string().uuid('유효한 인력 ID가 아닙니다.'),
});

export const personListQuerySchema = z.object({
  role: z
    .enum(['PM', 'Designer', 'Dev', 'No-code', 'QA', 'Sales'], {
      message: '유효한 역할이 아닙니다.',
    })
    .optional(),
  active: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  search: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .optional(),
});

export const personCreateSchema = z.object({
  name: z.string().trim().min(1, '이름은 필수입니다.').max(120),
  email: z
    .string()
    .trim()
    .min(1, '이메일은 필수입니다.')
    .email('유효한 이메일 주소를 입력해주세요.')
    .transform((value) => value.toLowerCase()),
  role: z.enum(['PM', 'Designer', 'Dev', 'No-code', 'QA', 'Sales']),
  contractType: z.enum(['정규직', '계약직', '프리랜서']),
  annualSalary: z.number().nonnegative().optional(),
  skillStacks: z.array(z.string().trim().min(1)).optional().default([]),
  active: z.boolean().optional().default(true),
});

export const personUpdateSchema = personCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: '수정할 필드를 하나 이상 포함해야 합니다.',
  }
);

export const personPermissionsSchema = z.object({
  personalWorkAccess: z.boolean().optional(),
  projectMenuAccess: z.boolean().optional(),
  projectCostAccess: z.boolean().optional(),
  clientMenuAccess: z.boolean().optional(),
  workforceMenuAccess: z.boolean().optional(),
  managerDashboardAccess: z.boolean().optional(),
  settingsMenuAccess: z.boolean().optional(),
});

export const personPermissionsUpdateSchema = personPermissionsSchema.refine(
  (value) => Object.keys(value).length > 0,
  {
    message: '변경할 권한을 하나 이상 포함해야 합니다.',
  }
);

export type PersonPermissionsInput = z.infer<typeof personPermissionsSchema>;
export type PersonCreateInput = z.infer<typeof personCreateSchema>;
export type PersonUpdateInput = z.infer<typeof personUpdateSchema>;
