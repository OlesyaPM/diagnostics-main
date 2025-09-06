"use client"

import { useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"

export default function ExternalCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    // Получаем токен из URL
    const token = searchParams.get("token")

    if (token) {
      // Перенаправляем на страницу пошаговой авторизации с токеном (сразу на второй шаг)
      router.push(`/auth/step-login?token=${token}`)
    } else {
      // Если токен отсутствует, перенаправляем на страницу входа
      router.push("/auth/login")
    }
  }, [searchParams, router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center justify-center p-6">
          <h1 className="mb-4 text-xl font-bold">Подготовка личного кабинета</h1>
          <div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-center text-gray-600">Пожалуйста, подождите...</p>
        </CardContent>
      </Card>
    </div>
  )
}
