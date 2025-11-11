"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/contexts/auth-context"

const signupSchema = z
  .object({
    name: z.string().min(2, "이름은 2자 이상 입력해주세요"),
    company: z.preprocess(
      (value) => {
        if (typeof value !== "string") return undefined
        const trimmed = value.trim()
        return trimmed.length ? trimmed : undefined
      },
      z.string().min(2, "회사명을 입력해주세요").optional(),
    ),
    email: z.string().email("유효한 이메일을 입력해주세요"),
    password: z
      .string()
      .min(8, "비밀번호는 8자 이상이어야 합니다")
      .regex(/[0-9]/, "숫자를 포함해야 합니다")
      .regex(/[a-zA-Z]/, "영문자를 포함해야 합니다"),
    confirmPassword: z.string().min(8, "비밀번호 확인을 입력해주세요"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "비밀번호가 일치하지 않습니다",
    path: ["confirmPassword"],
  })

type SignupFormValues = z.infer<typeof signupSchema>

export default function SignupPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { signup } = useAuth()
  const [rootError, setRootError] = useState<string | null>(null)

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      company: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  })

  const handleSubmit = async (values: SignupFormValues) => {
    setRootError(null)
    const result = await signup({
      email: values.email,
      password: values.password,
      metadata: {
        full_name: values.name,
        company: values.company,
      },
    })

    if (result.error) {
      setRootError(result.error)
      return
    }

    toast({
      title: "회원가입 요청 완료",
        description: "관리자 승인 절차가 시작되었으며 곧 연락을 드립니다.",
      })
    router.push("/auth/login?message=회원가입 요청이 접수되었습니다. 관리자의 승인을 기다려주세요.")
  }

  const {
    register,
    handleSubmit: rhfSubmit,
    formState: { errors, isSubmitting },
  } = form

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">회원가입</CardTitle>
          <CardDescription>정보를 입력하면 관리자가 승인 절차를 진행합니다. 별도 이메일 인증은 없습니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={rhfSubmit(handleSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">이름</Label>
              <Input id="name" placeholder="홍길동" {...register("name")} aria-invalid={errors.name ? "true" : "false"} />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">회사명 (선택)</Label>
              <Input
                id="company"
                placeholder="리트머스"
                {...register("company")}
                aria-invalid={errors.company ? "true" : "false"}
              />
              {errors.company && <p className="text-sm text-destructive">{errors.company.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">이메일</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                {...register("email")}
                aria-invalid={errors.email ? "true" : "false"}
              />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">비밀번호</Label>
              <Input
                id="password"
                type="password"
                placeholder="영문+숫자 포함 8자 이상"
                {...register("password")}
                aria-invalid={errors.password ? "true" : "false"}
              />
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">비밀번호 확인</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="한 번 더 입력해주세요"
                {...register("confirmPassword")}
                aria-invalid={errors.confirmPassword ? "true" : "false"}
              />
              {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>}
            </div>

            {rootError && <p className="text-sm text-destructive">{rootError}</p>}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "가입 처리 중..." : "회원가입"}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            이미 계정이 있으신가요?{" "}
            <Link href="/auth/login" className="text-primary underline-offset-4 hover:underline">
              로그인
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
