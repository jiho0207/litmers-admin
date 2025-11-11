"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/contexts/auth-context"

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "비밀번호는 8자 이상이어야 합니다")
      .regex(/[0-9]/, "숫자를 포함해야 합니다")
      .regex(/[a-zA-Z]/, "영문자를 포함해야 합니다"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "비밀번호가 일치하지 않습니다",
    path: ["confirmPassword"],
  })

type ResetForm = z.infer<typeof resetSchema>

export default function ResetPasswordPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { toast } = useToast()
  const { exchangeRecoveryCode, completePasswordReset, logout } = useAuth()
  const [status, setStatus] = useState<"verifying" | "ready" | "error">("verifying")
  const [statusMessage, setStatusMessage] = useState<string>("링크를 확인하는 중입니다.")
  const [rootError, setRootError] = useState<string | null>(null)

  const recoveryCode = useMemo(() => searchParams?.get("code") ?? null, [searchParams])

  useEffect(() => {
    if (!recoveryCode) {
      setStatus("error")
      setStatusMessage("유효하지 않은 링크입니다.")
      return
    }

    let cancelled = false
    ;(async () => {
      setStatus("verifying")
      const result = await exchangeRecoveryCode(recoveryCode)
      if (cancelled) return
      if (result.error) {
        setStatus("error")
        setStatusMessage(result.error)
        return
      }
      setStatus("ready")
      setStatusMessage("새로운 비밀번호를 설정해주세요.")
    })()

    return () => {
      cancelled = true
    }
  }, [exchangeRecoveryCode, recoveryCode])

  const form = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  })

  const handleSubmit = async (values: ResetForm) => {
    setRootError(null)
    const result = await completePasswordReset(values.password)
    if (result.error) {
      setRootError(result.error)
      return
    }

    toast({
      title: "비밀번호가 변경되었습니다",
      description: "새 비밀번호로 다시 로그인해주세요.",
    })

    await logout()
    router.push("/auth/login?message=비밀번호가 변경되었습니다. 다시 로그인해주세요.")
  }

  const {
    register,
    handleSubmit: rhfSubmit,
    formState: { errors, isSubmitting },
  } = form

  const isDisabled = status !== "ready"

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">비밀번호 재설정</CardTitle>
          <CardDescription>{statusMessage}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={rhfSubmit(handleSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="password">새 비밀번호</Label>
              <Input
                id="password"
                type="password"
                placeholder="영문+숫자 포함 8자 이상"
                {...register("password")}
                aria-invalid={errors.password ? "true" : "false"}
                disabled={isDisabled}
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
                disabled={isDisabled}
              />
              {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>}
            </div>

            {rootError && <p className="text-sm text-destructive">{rootError}</p>}

            <Button type="submit" className="w-full" disabled={isDisabled || isSubmitting}>
              {isSubmitting ? "변경 중..." : "비밀번호 변경"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
