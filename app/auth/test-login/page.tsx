"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function TestLoginPage() {
  const router = useRouter()
  const [token, setToken] = useState("")
  const [loading, setLoading] = useState(false)

  const generateToken = () => {
    const randomToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
    setToken(randomToken)
  }

  const handleLogin = () => {
    if (!token) {
      alert("Пожалуйста, введите или сгенерируйте токен")
      return
    }

    setLoading(true)
    router.push(`/auth/external-callback?token=${token}`)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-6">
        <h1 className="mb-6 text-2xl font-bold">Тестовая авторизация</h1>

        <div className="mb-4">
          <label className="mb-2 block text-sm font-medium text-gray-700">Внешний токен</label>
          <input
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full rounded-md border border-gray-300 p-2"
            placeholder="Введите токен или сгенерируйте новый"
          />
        </div>

        <div className="mb-6 flex space-x-2">
          <button onClick={generateToken} className="rounded-md bg-gray-200 px-4 py-2 text-gray-700 hover:bg-gray-300">
            Сгенерировать
          </button>

          <button
            onClick={handleLogin}
            disabled={loading}
            className="flex-1 rounded-md bg-brand px-4 py-2 text-brand-darkgray hover:bg-brand-light disabled:opacity-50"
          >
            {loading ? "Загрузка..." : "Войти с токеном"}
          </button>
        </div>

        <div className="text-sm text-gray-600">
          <p>Эта страница позволяет протестировать процесс авторизации с внешним токеном.</p>
          <p className="mt-2">1. Введите токен или нажмите "Сгенерировать" для создания случайного токена</p>
          <p className="mt-1">2. Нажмите "Войти с токеном" для перехода на страницу callback с этим токеном</p>
        </div>
      </div>
    </div>
  )
}
