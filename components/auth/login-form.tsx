"use client"

import type React from "react"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { sendOTP, verifyOTP } from "@/app/actions"

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [showOtpInput, setShowOtpInput] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Добавляем состояние для отслеживания процесса отправки и предотвращения двойных вызовов
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Используем ref для отслеживания последнего отправленного email
  const lastSubmittedEmail = useRef<string>("")
  const lastSubmittedTime = useRef<number>(0)

  // Добавляем ref для хранения requestId
  const currentRequestId = useRef<string>("")

  // Изменяем функцию handleEmailSubmit, чтобы предотвратить двойные вызовы
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Предотвращаем повторную отправку, если уже идет процесс
    if (isSubmitting || loading) {
      console.log("[Client] Prevented duplicate submission while loading")
      return
    }

    // Проверяем, не отправляли ли мы недавно тот же email
    const now = Date.now()
    if (lastSubmittedEmail.current === email && now - lastSubmittedTime.current < 5000) {
      console.log("[Client] Prevented duplicate email submission within 5 seconds")
      return
    }

    console.log(`[Client] Sending OTP request for email: ${email}`)

    setIsSubmitting(true)
    setLoading(true)
    setMessage(null)

    // Обновляем ref с последним отправленным email и временем
    lastSubmittedEmail.current = email
    lastSubmittedTime.current = now

    try {
      const redirectUrl = `${window.location.origin}/auth/callback`
      // Первый вызов без requestId
      const result = await sendOTP(email, redirectUrl)

      if (!result.success) {
        throw new Error(result.error)
      }

      // Сохраняем requestId для возможного повторного использования
      if (result.requestId) {
        currentRequestId.current = result.requestId
      }

      // Сохраняем email в localStorage для использования на странице верификации
      localStorage.setItem("auth_email", email)

      setMessage({
        type: "success",
        text: "Код подтверждения отправлен на вашу почту",
      })

      // Показываем форму для ввода OTP
      setShowOtpInput(true)
    } catch (error: any) {
      console.error("[Client] Error sending OTP:", error)
      setMessage({
        type: "error",
        text: error.message || "Произошла ошибка при отправке кода. Пожалуйста, попробуйте снова.",
      })
    } finally {
      setLoading(false)
      // Добавляем задержку перед сбросом флага отправки, чтобы предотвратить быстрые повторные клики
      setTimeout(() => setIsSubmitting(false), 1000)
    }
  }

  // Используем ref для отслеживания последнего отправленного OTP
  const lastSubmittedOTP = useRef<string>("")

  // Аналогично изменим функцию handleOtpSubmit
  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Предотвращаем повторную отправку, если уже идет процесс
    if (isSubmitting || loading) {
      console.log("[Client] Prevented duplicate OTP submission while loading")
      return
    }

    // Проверяем, не отправляли ли мы недавно тот же OTP
    if (lastSubmittedOTP.current === otp) {
      console.log("[Client] Prevented duplicate OTP submission")
      return
    }

    console.log(`[Client] Verifying OTP for email: ${email}, OTP: ${otp.substring(0, 2)}****`)

    setIsSubmitting(true)
    setLoading(true)
    setMessage(null)

    // Обновляем ref с последним отправленным OTP
    lastSubmittedOTP.current = otp

    try {
      // Используем сохраненный requestId, если он есть
      const result = await verifyOTP(email, otp, currentRequestId.current)

      if (!result.success) {
        throw new Error(result.error)
      }

      // Обновляем requestId для возможного повторного использования
      if (result.requestId) {
        currentRequestId.current = result.requestId
      }

      setMessage({
        type: "success",
        text: "Вход выполнен успешно! Перенаправление...",
      })

      // Добавляем небольшую задержку перед перенаправлением
      setTimeout(() => {
        // Перезагружаем страницу вместо простого перенаправления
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

      // Сбрасываем lastSubmittedOTP, чтобы пользователь мог повторить попытку с тем же кодом
      lastSubmittedOTP.current = ""
      setLoading(false)
      setIsSubmitting(false)
    }
  }

  // Также изменим функцию handleResendOtp
  const handleResendOtp = async () => {
    // Предотвращаем повторную отправку, если уже идет процесс
    if (isSubmitting || loading) {
      console.log("[Client] Prevented duplicate resend request while loading")
      return
    }

    // Проверяем, не отправляли ли мы недавно запрос на тот же email
    const now = Date.now()
    if (now - lastSubmittedTime.current < 5000) {
      console.log("[Client] Prevented resend request within 5 seconds of last request")
      return
    }

    console.log(`[Client] Resending OTP for email: ${email}`)

    setIsSubmitting(true)
    setLoading(true)
    setMessage(null)

    // Обновляем время последнего запроса
    lastSubmittedTime.current = now

    try {
      const redirectUrl = `${window.location.origin}/auth/callback`
      // Используем новый requestId для повторной отправки
      const result = await sendOTP(email, redirectUrl)

      if (!result.success) {
        throw new Error(result.error)
      }

      // Обновляем requestId
      if (result.requestId) {
        currentRequestId.current = result.requestId
      }

      setMessage({
        type: "success",
        text: "Новый код подтверждения отправлен на вашу почту",
      })
    } catch (error: any) {
      console.error("[Client] Error resending OTP:", error)

      // Проверяем, содержит ли сообщение об ошибке информацию о времени ожидания
      const waitTimeMatch = error.message?.match(/after (\d+) seconds/)
      if (waitTimeMatch && waitTimeMatch[1]) {
        const waitSeconds = Number.parseInt(waitTimeMatch[1], 10)
        setMessage({
          type: "error",
          text: `Пожалуйста, подождите ${waitSeconds} секунд перед повторной отправкой.`,
        })
      } else {
        setMessage({
          type: "error",
          text: error.message || "Произошла ошибка при отправке кода. Пожалуйста, попробуйте снова.",
        })
      }
    } finally {
      setLoading(false)
      setTimeout(() => setIsSubmitting(false), 1000)
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>{showOtpInput ? "Подтверждение входа" : "Вход в систему"}</CardTitle>
        <CardDescription>
          {showOtpInput
            ? "Введите 6-значный код, отправленный на вашу почту"
            : "Введите ваш email для получения кода подтверждения"}
        </CardDescription>
      </CardHeader>

      {message && (
        <div
          className={`mx-6 p-3 rounded-md ${
            message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      {!showOtpInput ? (
        // Форма для ввода email
        <form onSubmit={handleEmailSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={loading || isSubmitting}>
              {loading ? "Отправка..." : "Получить код"}
            </Button>
          </CardFooter>
        </form>
      ) : (
        // Форма для ввода OTP
        <form onSubmit={handleOtpSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                disabled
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
              />
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={handleResendOtp}
                className="text-sm text-blue-600 hover:text-blue-800"
                disabled={loading || isSubmitting}
              >
                Отправить код повторно
              </button>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-2">
            <Button type="submit" className="w-full" disabled={loading || isSubmitting}>
              {loading ? "Проверка..." : "Подтвердить"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setShowOtpInput(false)}
              disabled={loading || isSubmitting}
            >
              Назад
            </Button>
          </CardFooter>
        </form>
      )}
    </Card>
  )
}
