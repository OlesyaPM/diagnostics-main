"use client"

import { useEffect, useState } from "react"
import ChecklistList from "@/components/checklist-list"
import { AuthCheck } from "@/components/auth/auth-check"
import { useRouter } from "next/navigation"
import { getCurrentUser, getUserCompanyProfile, getChecklistsWithQuestionCount } from "@/app/actions"

export default function Dashboard() {
  const [checklists, setChecklists] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const router = useRouter()

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Получаем текущего пользователя через серверную функцию
        const user = await getCurrentUser()
        setUser(user)

        if (!user) {
          setLoading(false)
          return
        }

        console.log("[Dashboard] Пользователь авторизован:", user.email)

        // Получаем профиль компании пользователя через серверную функцию
        const profileData = await getUserCompanyProfile(user.id)

        // Если у пользователя нет профиля компании, перенаправляем на страницу создания
        if (!profileData) {
          console.log("[Dashboard] Профиль компании не найден, перенаправляем на страницу создания")
          router.push("/company-new")
          return
        }

        // Получаем список чеклистов через серверную функцию
        const checklistsWithQuestionCount = await getChecklistsWithQuestionCount()
        setChecklists(checklistsWithQuestionCount)
      } catch (error) {
        console.error("Ошибка при получении данных:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [router])

  if (loading) {
    return (
      <div className="py-10">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse bg-gray-200 h-8 w-1/3 mb-6 rounded"></div>
          <div className="animate-pulse bg-gray-200 h-4 w-2/3 mb-10 rounded"></div>
          <div className="grid grid-cols-1 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse bg-gray-200 h-32 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <AuthCheck>
      <div className="py-10">
        <div className="max-w-4xl mx-auto px-4">
          <h1 className="text-3xl font-bold text-center mb-2">Доступные тесты по охране труда</h1>
          <p className="text-gray-600 text-center mb-10">
            Выберите интересующий вас тест и начните диагностику системы охраны труда в вашей организации.
          </p>

          <ChecklistList checklists={checklists} publicMode={false} />
        </div>
      </div>
    </AuthCheck>
  )
}
