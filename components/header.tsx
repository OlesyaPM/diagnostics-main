"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"
import { getCurrentUser, signOut } from "@/app/actions"

export function Header() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await getCurrentUser()

        if (user) {
          console.log("[Header] Пользователь авторизован:", user.email)
          setUser(user)
        } else {
          console.log("[Header] Пользователь не авторизован")
        }
      } catch (error) {
        console.error("[Header] Ошибка при проверке авторизации:", error)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  const handleLogout = async () => {
    try {
      await signOut()
      window.location.href = "/"
    } catch (error) {
      console.error("Ошибка при выходе:", error)
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
      <div className="container mx-auto py-4 px-4 flex justify-between items-center">
        <div className="flex items-center">
          <Link href="/" className="flex items-center py-[5px]">
            <Image src="/logo.svg" alt="Логотип" width={50} height={50} priority className="h-[50px] w-auto" />
          </Link>
        </div>

        {!loading && (
          <div className="flex items-center space-x-6">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="bg-yellow-400 hover:bg-yellow-500 text-gray-800 font-medium py-2 px-4 rounded"
                >
                  Мои чеклисты
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Выход
                </Button>
              </>
            ) : (
              <>
                <Link href="/#benefits" className="text-brand-darkgray hover:text-brand transition-colors">
                  Преимущества
                </Link>
                <Link href="/#how-it-works" className="text-brand-darkgray hover:text-brand transition-colors">
                  Как это работает
                </Link>
                <Link href="/#faq" className="text-brand-darkgray hover:text-brand transition-colors">
                  Вопросы и ответы
                </Link>
                <Link
                  href="/#checklists"
                  className="bg-yellow-400 hover:bg-yellow-500 text-gray-800 font-medium py-2 px-4 rounded"
                >
                  Начать диагностику
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
