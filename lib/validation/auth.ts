import { z } from 'zod';

export const signupSchema = z.object({
  email: z
    .string()
    .email('올바른 이메일 형식을 입력해주세요.')
    .min(1, '이메일은 필수입니다.')
    .transform((email) => email.toLowerCase().trim()),
  password: z
    .string()
    .min(6, '비밀번호는 최소 6자 이상이어야 합니다.')
    .max(72, '비밀번호는 최대 72자까지 가능합니다.'),
  fullName: z
    .string()
    .trim()
    .min(1, '이름은 필수입니다.')
    .max(100, '이름은 100자 이하로 입력해주세요.'),
  phone: z
    .string()
    .trim()
    .optional(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .email('올바른 이메일 형식을 입력해주세요.')
    .min(1, '이메일은 필수입니다.'),
  password: z
    .string()
    .min(1, '비밀번호는 필수입니다.'),
});

export const approvalIdParamSchema = z.object({
  approvalId: z.string().uuid('유효한 승인 ID가 아닙니다.'),
});

export const approveUserSchema = z
  .object({
    linkedPersonId: z.string().trim().min(1, '인력 ID는 필수입니다.').optional(),
    createNewPerson: z.boolean().optional().default(false),
    newPersonData: z
      .object({
        name: z.string().min(1),
        role: z.enum(['PM', 'Designer', 'Dev', 'No-code', 'QA', 'Sales']),
        contractType: z.enum(['정규직', '계약직', '프리랜서']),
        annualSalary: z.number().optional(),
        skillStacks: z.array(z.string()).optional(),
      })
      .optional(),
  })
  .refine(
    (value) => {
      if (value.createNewPerson) {
        return Boolean(value.newPersonData);
      }
      return Boolean(value.linkedPersonId);
    },
    {
      message: '신규 생성 또는 기존 인력 연결 중 하나를 선택해야 합니다.',
      path: ['linkedPersonId'],
    }
  );

export const rejectUserSchema = z.object({
  reason: z.string().min(1, '거절 사유는 필수입니다.').max(500),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ApproveUserInput = z.infer<typeof approveUserSchema>;
export type RejectUserInput = z.infer<typeof rejectUserSchema>;
