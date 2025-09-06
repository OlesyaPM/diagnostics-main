"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import DadataCompanySearch from "@/components/dadata-company-search"
import { createCompanyProfile, getCurrentSession, getCurrentUser, getUserCompanyProfile } from "@/app/actions"

interface DadataParty {
  value: string
  unrestricted_value: string
  data: {
    inn: string
    kpp: string
    ogrn: string
    name: {
      full_with_opf: string
      short_with_opf: string
    }
    address: {
      value: string
    }
  }
}

export default function NewCompanyPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [existingProfile, setExistingProfile] = useState<any>(null)
  const [formData, setFormData] = useState({
    name: "",
    inn: "",
  })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Используем серверную аутентификацию
        const session = await getCurrentSession()

        if (!session) {
          console.log("[NewCompanyPage] Сессия отсутствует, перенаправление на страницу авторизации")
          router.push("/auth/step-login")
          return
        }

        console.log("[NewCompanyPage] Пользователь авторизован:", session.user.email)
        setUser(session.user)
        setAuthChecked(true)

        // Проверяем, есть ли у пользователя уже профиль компании через серверную функцию
        const profileData = await getUserCompanyProfile(session.user.id)

        if (profileData) {
          console.log("[NewCompanyPage] Найден существующий профиль компании:", profileData.name)
          setExistingProfile(profileData)
        } else {
          console.log("[NewCompanyPage] Профиль компании не найден, можно создать новый")
        }
      } catch (error: any) {
        console.error("[NewCompanyPage] Непредвиденная ошибка:", error)
        setError("Непредвиденная ошибка: " + error.message)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [router])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleCompanySelect = (company: DadataParty) => {
    setFormData({
      name: company.data.name.short_with_opf || company.value,
      inn: company.data.inn || "",
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      if (!user) {
        throw new Error("Пользователь не авторизован")
      }

      // Создаем профиль компании
      const result = await createCompanyProfile({
        ...formData,
        user_id: user.id,
      })

      if (!result.success) {
        throw new Error(result.error)
      }

      // Перенаправляем на главную страницу после успешного создания
      router.push("/dashboard")
    } catch (err: any) {
      console.error("[NewCompanyPage] Ошибка при создании профиля компании:", err)
      setError(err.message || "Произошла ошибка при создании профиля компании")
    } finally {
      setSubmitting(false)
    }
  }

  // Если авторизация еще проверяется, показываем индикатор загрузки
  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4 text-center">
        <div className="flex flex-col items-center justify-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand"></div>
          <p>Проверка авторизации...</p>
        </div>
      </div>
    )
  }

  // Если пользователь не авторизован и проверка завершена, показываем сообщение
  if (!user && authChecked) {
    return (
      <div className="container mx-auto py-8 px-4 text-center">
        <Card>
          <CardHeader>
            <CardTitle>Требуется авторизация</CardTitle>
            <CardDescription>Для создания профиля компании необходимо авторизоваться</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4">Вы не авторизованы в системе. Пожалуйста, войдите в свой аккаунт.</p>
            {error && <div className="text-red-500 text-sm p-2 bg-red-50 rounded mb-4">{error}</div>}
          </CardContent>
          <CardFooter>
            <Link href="/auth/step-login" className="w-full">
              <Button className="w-full">Перейти к авторизации</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    )
  }

  // Если у пользователя уже есть профиль компании
  if (existingProfile) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-md mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>У вас уже есть профиль компании</CardTitle>
              <CardDescription>Вы можете иметь только один профиль компании</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                У вас уже создан профиль компании: <strong>{existingProfile.name}</strong>
              </p>
              <p>Если вы хотите изменить данные компании, перейдите на страницу профиля.</p>
            </CardContent>
            <CardFooter>
              <Link href={`/company/${existingProfile.id}`} className="w-full">
                <Button className="w-full">Перейти к профилю компании</Button>
              </Link>
            </CardFooter>
          </Card>
        </div>
      </div>
    )
  }

  // Форма создания профиля компании
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-md mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Создание профиля компании</CardTitle>
            <CardDescription>Введите информацию о компании для прохождения тестирования</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && <div className="text-red-500 text-sm p-2 bg-red-50 rounded">{error}</div>}

              <div className="space-y-2">
                <Label htmlFor="company-search">Поиск организации</Label>
                <DadataCompanySearch onSelect={handleCompanySelect} />
                <p className="text-xs text-gray-500">
                  Введите название или ИНН организации для быстрого заполнения данных
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Название компании *</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="ООО 'Компания'"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="inn">ИНН</Label>
                <Input id="inn" name="inn" value={formData.inn} onChange={handleChange} placeholder="1234567890" />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Создание..." : "Создать профиль"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  )
}
