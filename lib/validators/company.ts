import { z } from "zod"

export const optionalTextField = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))

export const websiteField = z
  .string()
  .optional()
  .transform((value, ctx) => {
    if (!value || typeof value !== "string") return undefined
    const trimmed = value.trim()
    if (!trimmed) return undefined

    const attempts = [trimmed, `https://${trimmed}`]
    for (const attempt of attempts) {
      try {
        return new URL(attempt).toString()
      } catch {
        // continue trying
      }
    }

    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "유효한 URL을 입력해주세요.",
      path: ["website"],
    })
    return z.NEVER
  })

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+(\.[^\s@]+)*$/

export const contactSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(1, "이름은 필수입니다."),
    phone: optionalTextField,
    email: optionalTextField.refine((value) => !value || BASIC_EMAIL_REGEX.test(value), {
      message: "유효한 이메일을 입력해주세요.",
    }),
    role: optionalTextField,
    notes: optionalTextField,
    isPrimary: z.boolean().optional(),
  })
  .refine(
    (contact) => {
      if (contact.phone) {
        const digits = contact.phone.replace(/\D/g, "")
        return digits.length >= 3
      }
      return true
    },
    { message: "전화번호 형식이 올바르지 않습니다.", path: ["phone"] },
  )

export const companySchema = z.object({
  name: z.string().min(1, "회사명은 필수입니다."),
  businessRegistrationNumber: optionalTextField,
  address: optionalTextField,
  website: websiteField,
  notes: optionalTextField,
  contacts: z.array(contactSchema).min(1, "최소 1명의 담당자가 필요합니다."),
})

export type CompanyPayload = z.infer<typeof companySchema>
