import { z } from 'zod';

export const companyListQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export const companyCreateSchema = z.object({
  name: z.string().trim().min(1, '회사 이름은 필수입니다.').max(120),
  notes: z
    .string()
    .trim()
    .max(2000, '노트는 2000자 이하로 작성해주세요.')
    .optional()
    .nullable(),
});

export const companyUpdateSchema = companyCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: '수정할 필드를 하나 이상 포함해야 합니다.',
  }
);

export const companyIdParamSchema = z.object({
  companyId: z.string().uuid('유효한 회사 ID가 아닙니다.'),
});

export const companyContactIdParamSchema = z.object({
  contactId: z.string().uuid('유효한 연락처 ID가 아닙니다.'),
});

export const companyContactCreateSchema = z.object({
  name: z.string().trim().min(1, '담당자 이름은 필수입니다.').max(120),
  phone: z
    .string()
    .trim()
    .max(50, '전화번호는 50자 이하로 작성해주세요.')
    .optional()
    .nullable(),
  email: z
    .string()
    .trim()
    .email('올바른 이메일 형식을 입력해주세요.')
    .optional()
    .nullable(),
  isPrimary: z.boolean().optional().default(false),
});

export const companyContactUpdateSchema = companyContactCreateSchema
  .extend({
    isPrimary: z.boolean().optional(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: '수정할 필드를 하나 이상 포함해야 합니다.',
  });

export type CompanyListQueryInput = z.infer<typeof companyListQuerySchema>;
export type CompanyCreateInput = z.infer<typeof companyCreateSchema>;
export type CompanyUpdateInput = z.infer<typeof companyUpdateSchema>;
export type CompanyContactCreateInput = z.infer<typeof companyContactCreateSchema>;
export type CompanyContactUpdateInput = z.infer<typeof companyContactUpdateSchema>;

