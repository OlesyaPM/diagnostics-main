"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"

export default function ClientAuth({ email }: { email: string }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [sessionInfo, setSessionInfo] = useState<any>(null)
  const [debugInfo, setDebugInfo] = useState<any>(null)

  const handleAuth = async () => {
    if (loading) return
    setLoading(true)
    setError(null)

    try {
      console.log("[Client] Выполняем вход для пользователя:", email)

      // Получаем информацию о ключах API для отладки
      try {
        const response = await fetch("/api/debug/api-keys")
        const data = await response.json()
        setDebugInfo(data)
        console.log("[Client] Информация о ключах API:", data)
      } catch (err: any) {
        console.error("[Client] Ошибка при получении информации о ключах API:", err)
      }

      // Используем серверный API для аутентификации
      console.log("[Client] Отправляем запрос на серверный API аутентификации")
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Ошибка при входе")
      }

      if (!data.success || !data.session) {
        throw new Error("Сессия не создана")
      }

      console.log("[Client] Вход выполнен успешно через серверный API")
      setSuccess(true)
      setSessionInfo({
        user: data.user,
        session: {
          access_token: data.session.access_token ? "Установлен" : "Не установлен",
          refresh_token: data.session.refresh_token ? "Установлен" : "Не установлен",
          expires_at: data.session.expires_at,
        },
      })

      // Сессия устанавливается на сервере через cookies, клиентская установка не нужна
      console.log("[Client] Сессия успешно создана на сервере")

      // Перенаправляем на dashboard
      setTimeout(() => {
        window.location.href = "/dashboard"
      }, 2000)
    } catch (err: any) {
      console.error("[Client] Ошибка при входе:", err)
      setError(err.message || "Произошла ошибка при входе")
    } finally {
      setLoading(false)
    }
  }

  // Автоматически выполняем вход при монтировании компонента
  useEffect(() => {
    handleAuth()
  }, [])

  return (
    <div className="p-4 bg-white rounded-lg shadow">
      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md">{error}</div>}

      {success ? (
        <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-md">Вход выполнен успешно! Перенаправление...</div>
      ) : (
        <>
          <p className="mb-4">Email: {email}</p>
          <Button onClick={handleAuth} disabled={loading} className="w-full">
            {loading ? "Выполняется вход..." : "Войти снова"}
          </Button>
        </>
      )}

      {debugInfo && (
        <div className="mt-4 rounded-md bg-blue-50 p-4">
          <p className="mb-2 text-sm font-medium">Информация о ключах API:</p>
          <pre className="max-h-40 overflow-auto text-xs">{JSON.stringify(debugInfo, null, 2)}</pre>
        </div>
      )}

      {sessionInfo && (
        <div className="mt-4 rounded-md bg-blue-50 p-4">
          <p className="mb-2 text-sm font-medium">Информация о сессии:</p>
          <pre className="max-h-40 overflow-auto text-xs">{JSON.stringify(sessionInfo, null, 2)}</pre>
        </div>
      )}
    </div>
  )
}
