"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import ClientAuth from "@/components/auth/client-auth"

export default function StepLoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [token, setToken] = useState(searchParams.get("token") || "")
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  // Если токен есть в URL, автоматически переходим к шагу 2
  useEffect(() => {
    if (token) {
      setStep(2)
    }
  }, [token])

  const handleRedirectToAuth = () => {
    // Жестко заданный URL для авторизации
    const authServiceUrl = "https://test.glav.pro/site/login"

    // Получаем базовый URL приложения для callback
    // Если NEXT_PUBLIC_APP_URL не задан, используем текущий хост
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.host}` : "http://localhost:3000")

    const callbackUrl = `${appUrl}/auth/external-callback`

    console.log("Перенаправление на:", authServiceUrl)
    console.log("С callback URL:", callbackUrl)

    // Формируем URL для перенаправления
    const redirectUrl = `${authServiceUrl}?callback=${encodeURIComponent(callbackUrl)}`

    // Перенаправляем пользователя
    window.location.href = redirectUrl
  }

  const handleStep2 = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/auth/direct-create-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token }),
      })

      const data = await response.json()

      if (data.success) {
        setUserId(data.userId)
        setUserEmail(data.userEmail)
        setStep(3)
      } else {
        setError(data.error || "Ошибка создания пользователя")
      }
    } catch (err: any) {
      setError(err.message || "Произошла ошибка")
    } finally {
      setLoading(false)
    }
  }

  // Если мы на шаге 2 и есть токен, автоматически запускаем создание пользователя
  useEffect(() => {
    if (step === 2 && token && !loading) {
      handleStep2()
    }
  }, [step, token])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">
            {step === 1 && "Авторизация"}
            {step === 2 && "Создание личного кабинета"}
            {step === 3 && "Вход в систему"}
          </CardTitle>
          <CardDescription className="text-center">
            {step === 1 && "Для продолжения работы необходима авторизация"}
            {step === 2 && "Пожалуйста, подождите, создаем ваш личный кабинет"}
            {step === 3 && "Вы успешно авторизованы"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <div className="space-y-4 text-center">
              <p className="py-4 text-gray-600">
                Для входа в систему вам необходимо авторизоваться через аккаунт на glav.pro
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col items-center justify-center py-6">
              <div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
              <p className="text-center text-gray-600">Создаем ваш личный кабинет...</p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-col items-center justify-center py-6">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                  <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                </div>
                <p className="text-center text-gray-600">Личный кабинет успешно создан!</p>

                {/* Скрытый компонент для авторизации */}
                <div className="hidden">{userEmail && <ClientAuth email={userEmail} />}</div>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-md bg-red-50 p-4 text-red-800">
              <p className="font-medium">Ошибка:</p>
              <p>{error}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-center">
          {step === 1 && <Button onClick={handleRedirectToAuth}>Перейти на сайт glav.pro</Button>}
          {step === 3 && <Button onClick={() => router.push("/dashboard")}>Перейти в личный кабинет</Button>}
        </CardFooter>
      </Card>
    </div>
  )
}
