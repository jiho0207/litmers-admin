import { z } from 'zod';

const statusEnum = z.enum(['계획', '진행', '완료', '보류', 'archived']);
const dateString = () =>
  z
    .string()
    .regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/u, 'YYYY-MM-DD 형식의 날짜여야 합니다.');

export const projectListQuerySchema = z.object({
  status: statusEnum.optional(),
  contractId: z.string().uuid('유효한 계약 ID가 아닙니다.').optional(),
  assigneeId: z.string().uuid('유효한 인력 ID가 아닙니다.').optional(),
  search: z.string().trim().min(1).max(120).optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export const projectCreateSchema = z.object({
  contractId: z.string().uuid('유효한 계약 ID가 아닙니다.'),
  name: z.string().trim().min(1, '프로젝트 이름은 필수입니다.').max(200),
  status: statusEnum.optional(),
});

export const projectUpdateSchema = projectCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: '수정할 필드를 하나 이상 포함해야 합니다.',
  }
);

export const projectIdParamSchema = z.object({
  projectId: z.string().uuid('유효한 프로젝트 ID가 아닙니다.'),
});

export const workItemIdParamSchema = z.object({
  workItemId: z.string().uuid('유효한 작업 ID가 아닙니다.'),
});

export const workItemCreateSchema = z.object({
  assigneeId: z.string().uuid('유효한 인력 ID가 아닙니다.'),
  role: z.enum(['PM', 'Designer', 'Dev', 'No-code', 'QA']),
  title: z.string().trim().min(1, '작업 제목은 필수입니다.').max(200),
  memo: z.string().trim().max(2000).nullable().optional(),
  startDate: dateString().nullable().optional(),
  endDate: dateString().nullable().optional(),
  workloadPct: z.number().min(0).max(100).nullable().optional(),
});

export const workItemUpdateSchema = workItemCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: '수정할 필드를 하나 이상 포함해야 합니다.',
  }
);

