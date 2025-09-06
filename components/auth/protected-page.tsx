"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { checkAuthAndRedirect } from "@/app/auth/actions"

interface ProtectedPageProps {
  children: React.ReactNode
}

export default function ProtectedPage({ children }: ProtectedPageProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    async function checkAuth() {
      try {
        const result = await checkAuthAndRedirect(window.location.pathname)

        if (result.isAuthenticated) {
          setIsAuthenticated(true)
        }
        // Если пользователь не авторизован, функция checkAuthAndRedirect
        // автоматически выполнит редирект на внешний сервис авторизации
      } catch (error) {
        console.error("Error checking authentication:", error)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [router])

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand border-t-transparent"></div>
        <p className="mt-4 text-gray-600">Проверка авторизации...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    // Этот блок не должен выполняться, так как checkAuthAndRedirect
    // должен автоматически перенаправить неавторизованных пользователей
    return null
  }

  return <>{children}</>
}
