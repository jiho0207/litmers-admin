"use client"

import { useState } from "react"
import Link from "next/link"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/contexts/auth-context"

const resetSchema = z.object({
  email: z.string().email("유효한 이메일을 입력해주세요"),
})

type ResetFormValues = z.infer<typeof resetSchema>

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth()
  const { toast } = useToast()
  const [rootError, setRootError] = useState<string | null>(null)

  const form = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    mode: "onChange",
    defaultValues: { email: "" },
  })

  const handleSubmit = async (values: ResetFormValues) => {
    setRootError(null)
    const result = await requestPasswordReset(values.email)
    if (result.error) {
      setRootError(result.error)
      return
    }
    toast({
      title: "비밀번호 재설정 메일을 전송했습니다",
      description: "메일함을 확인하고 안내에 따라주세요.",
    })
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
          <CardTitle className="text-2xl font-bold">비밀번호 재설정</CardTitle>
          <CardDescription>등록된 이메일로 재설정 링크를 보내드립니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={rhfSubmit(handleSubmit)} className="space-y-5">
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

            {rootError && <p className="text-sm text-destructive">{rootError}</p>}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "전송 중..." : "재설정 링크 보내기"}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            <Link href="/auth/login" className="text-primary underline-offset-4 hover:underline">
              로그인으로 돌아가기
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
