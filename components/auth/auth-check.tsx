"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getCurrentUser } from "@/app/actions"

export function AuthCheck({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await getCurrentUser()

        if (user) {
          console.log("[AuthCheck] Пользователь авторизован:", user.email)
          setIsAuthenticated(true)
        } else {
          console.log("[AuthCheck] Пользователь не авторизован, перенаправляем")
          router.push("/auth/step-login")
        }
      } catch (error) {
        console.error("[AuthCheck] Ошибка при проверке авторизации:", error)
        router.push("/auth/step-login")
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [router])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null // Будет перенаправлено в useEffect
  }

  return <>{children}</>
}
