"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

export default function TestAuthPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) {
      setError("Email is required")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/auth/test-auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()
      setResult(data)

      if (!data.success) {
        setError(data.error || "An error occurred")
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const generateRandomEmail = () => {
    const uniqueId = Date.now().toString() + Math.random().toString(36).substring(2, 7)
    setEmail(`user_${uniqueId}@example.com`)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Тестирование авторизации</CardTitle>
          <CardDescription>Проверка работы авторизации в Supabase</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <div className="flex space-x-2">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Введите email"
                  className="flex-1"
                />
                <Button type="button" variant="outline" onClick={generateRandomEmail}>
                  Сгенерировать
                </Button>
              </div>
            </div>

            {error && (
              <div className="rounded-md bg-red-50 p-4 text-red-800">
                <p className="font-medium">Ошибка:</p>
                <p>{error}</p>
              </div>
            )}

            {result && (
              <div className="rounded-md bg-gray-50 p-4">
                <p className="mb-2 text-sm font-medium">Результат:</p>
                <pre className="max-h-40 overflow-auto text-xs">{JSON.stringify(result, null, 2)}</pre>
              </div>
            )}
          </form>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSubmit} disabled={loading} className="w-full">
            {loading ? "Проверка..." : "Проверить авторизацию"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
