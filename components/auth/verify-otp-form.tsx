"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { verifyOTP } from "@/app/actions"

export default function VerifyOTPForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Добавляем состояние для отслеживания процесса отправки
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Добавляем ref для отслеживания последнего отправленного кода и времени отправки
  const lastSubmittedOTP = useRef<string>("")
  const lastSubmitTime = useRef<number>(0)

  // Добавляем ref для отслеживания запроса в процессе
  const pendingRequest = useRef<Promise<any> | null>(null)

  useEffect(() => {
    // Получаем email из localStorage, если он был сохранен
    const savedEmail = localStorage.getItem("auth_email")
    if (savedEmail) {
      setEmail(savedEmail)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Предотвращаем повторную отправку
    if (isSubmitting || loading) {
      console.log("[Client] Prevented form resubmission while loading")
      return
    }

    // Проверяем, не отправляли ли мы уже этот код недавно (в течение 5 секунд)
    const now = Date.now()
    if (lastSubmittedOTP.current === otp && now - lastSubmitTime.current < 5000) {
      console.log("[Client] Prevented duplicate code submission within 5 seconds")
      return
    }

    console.log(`[Client] Sending verification code: ${otp} for ${email}`)

    setIsSubmitting(true)
    setLoading(true)
    setMessage(null)

    // Сохраняем текущий код и время как последние отправленные
    lastSubmittedOTP.current = otp
    lastSubmitTime.current = now

    try {
      // Используем только серверное действие для верификации
      const result = await verifyOTP(email, otp)

      if (!result.success) {
        throw new Error(result.error)
      }

      setMessage({
        type: "success",
        text: "Вход выполнен успешно! Перенаправление...",
      })

      // Добавляем небольшую задержку перед перенаправлением
      setTimeout(() => {
        // Успешная верификация, перенаправляем на главную страницу
        window.location.href = "/"
      }, 1000)
    } catch (error: any) {
      console.error("[Client] Error verifying OTP:", error)

      // Проверяем, содержит ли сообщение об ошибке информацию о времени ожидания
      const waitTimeMatch = error.message?.match(/after (\d+) seconds/)
      if (waitTimeMatch && waitTimeMatch[1]) {
        const waitSeconds = Number.parseInt(waitTimeMatch[1], 10)
        setMessage({
          type: "error",
          text: `Пожалуйста, подождите ${waitSeconds} секунд перед повторной попыткой.`,
        })
      } else {
        setMessage({
          type: "error",
          text: error.message || "Неверный код. Пожалуйста, попробуйте снова.",
        })
      }

      // Сбрасываем последний отправленный код при ошибке
      lastSubmittedOTP.current = ""
    } finally {
      setLoading(false)
      // Добавляем задержку перед сбросом флага отправки
      setTimeout(() => {
        setIsSubmitting(false)
      }, 2000)
    }
  }

  // Добавляем обработчик для предотвращения двойного нажатия на кнопку
  const handleButtonClick = (e: React.MouseEvent) => {
    if (isSubmitting || loading) {
      e.preventDefault()
      console.log("[Client] Prevented button click while submitting")
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Подтверждение входа</CardTitle>
        <CardDescription>Введите 6-значный код, отправленный на ваш email</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {message && (
            <div
              className={`p-3 rounded-md ${
                message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              disabled={isSubmitting || loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="otp">Код подтверждения</Label>
            <Input
              id="otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              maxLength={6}
              required
              disabled={isSubmitting || loading}
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={loading || isSubmitting} onClick={handleButtonClick}>
            {loading ? "Проверка..." : "Подтвердить"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
