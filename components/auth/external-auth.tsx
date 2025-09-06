"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

export default function ExternalAuth({ token }: { token: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (token) {
      handleAuth()
    }
  }, [token])

  const handleAuth = async () => {
    if (!token || loading) return

    setLoading(true)
    setError(null)

    try {
      // Сначала проверяем, существует ли пользователь с таким токеном
      const response = await fetch("/api/auth/check-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || "Ошибка проверки токена")
      }

      // Если пользователь существует, авторизуемся через серверный API
      if (data.userExists) {
        const loginResponse = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: data.email }),
        })

        const loginData = await loginResponse.json()

        if (!loginData.success) {
          throw new Error(loginData.error || "Ошибка авторизации")
        }

        setSuccess(true)

        // Редирект на главную страницу
        setTimeout(() => {
          window.location.href = "/"
        }, 1000)
      } else {
        // Если пользователь не существует, создаем его
        const createResponse = await fetch("/api/auth/create-user", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        })

        const createData = await createResponse.json()

        if (!createData.success) {
          throw new Error(createData.error || "Ошибка создания пользователя")
        }

        // Авторизуемся через серверный API
        const loginResponse = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: createData.email }),
        })

        const loginData = await loginResponse.json()

        if (!loginData.success) {
          throw new Error(loginData.error || "Ошибка авторизации")
        }

        setSuccess(true)

        // Редирект на главную страницу
        setTimeout(() => {
          window.location.href = "/"
        }, 1000)
      }
    } catch (err: any) {
      console.error("Ошибка авторизации:", err)
      setError(err.message || "Произошла ошибка при авторизации")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-4 bg-white rounded-lg shadow">
      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md">{error}</div>}

      {success ? (
        <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-md">Авторизация успешна! Перенаправление...</div>
      ) : (
        <>
          <p className="mb-4">Токен: {token || "Не указан"}</p>
          <Button onClick={handleAuth} disabled={loading || !token} className="w-full">
            {loading ? "Авторизация..." : "Авторизоваться с токеном"}
          </Button>
        </>
      )}
    </div>
  )
}
