"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { getCurrentUser, getCompanyProfile, getChecklist, getTestResult, getAllResults, getCurrentSession } from "@/app/actions"

interface TestResult {
  id: string
  company_profile_id: string
  checklist_uuid: string
  positive_answers: number
  total_questions: number
  percentage: number
  result_category: string
  completed_at: string
  is_completed: boolean
}

interface CompanyProfile {
  id: string
  name: string
  user_id: string
}

interface Checklist {
  number: number
  uuid: string
  title: string
}

interface RankingInfo {
  percentile: number
  totalCompanies: number
  betterThan: number
}

export default function ResultPage() {
  const params = useParams()
  const router = useRouter()
  const checklistNumber = params?.checklist as string
  const companyId = params?.company as string

  const [user, setUser] = useState<any>(null)
  const [result, setResult] = useState<TestResult | null>(null)
  const [company, setCompany] = useState<CompanyProfile | null>(null)
  const [checklist, setChecklist] = useState<Checklist | null>(null)
  const [ranking, setRanking] = useState<RankingInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Use server-side authentication
        const session = await getCurrentSession()
        
        if (session) {
          setUser(session.user)
        } else {
          // Fallback to getCurrentUser if session is not available
          const userData = await getCurrentUser()
          setUser(userData)
        }

        setAuthChecked(true)

        // Continue with data fetching regardless of authentication status
        // This allows viewing results even if there are auth issues

        // Получаем информацию о компании
        const companyData = await getCompanyProfile(companyId)

        if (!companyData) {
          throw new Error("Компания не найдена")
        }

        setCompany(companyData)

        // Получаем информацию о чеклисте, включая UUID
        const checklistData = await getChecklist(checklistNumber)

        if (!checklistData) {
          throw new Error("Чеклист не найден")
        }

        setChecklist(checklistData)

        // Получаем последний результат тестирования по UUID чеклиста
        const resultData = await getTestResult(companyId, checklistData.uuid)

        if (!resultData) {
          throw new Error("Результаты тестирования не найдены")
        }

        setResult(resultData)

        // Получаем все результаты для этого чеклиста, чтобы рассчитать рейтинг
        const allResults = await getAllResults(checklistData.uuid)

        // Рассчитываем рейтинг
        if (allResults && allResults.length > 1) {
          // Проверяем, что есть хотя бы 2 результата для сравнения
          const totalCompanies = allResults.length
          const companyPercentage = resultData.percentage

          // Считаем, сколько компаний имеют результат хуже, чем у текущей
          const betterThan = allResults.filter((r) => companyPercentage > r.percentage).length

          // Рассчитываем процентиль (какой процент компаний имеет результат хуже)
          const percentile = Math.round((betterThan / totalCompanies) * 100)

          // Если процентиль равен 0 (нет компаний с худшим результатом), показываем 99%
          setRanking({
            percentile: percentile > 0 ? percentile : 99,
            totalCompanies,
            betterThan,
          })
        } else {
          // Если нет других результатов для сравнения, показываем "лучше 99% предприятий"
          setRanking({
            percentile: 99,
            totalCompanies: 1,
            betterThan: 0,
          })
        }
      } catch (err: any) {
        console.error("Error fetching data:", err)
        setError(err.message || "Произошла ошибка при загрузке данных")
      } finally {
        setLoading(false)
      }
    }

    if (checklistNumber && companyId) {
      fetchData()
    }
  }, [checklistNumber, companyId, router])

  // Функция для получения цвета категории результата
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "Критический уровень": "bg-red-500",
      "Низкий уровень": "bg-orange-500",
      "Средний уровень": "bg-yellow-500",
      "Хороший уровень": "bg-brand",
      "Отличный уровень": "bg-green-500",
    }
    return colors[category] || "bg-gray-500"
  }

  // Функция для получения описания категории результата
  const getCategoryDescription = (category: string) => {
    const descriptions: Record<string, string> = {
      "Критический уровень": "Требуется немедленное вмешательство и исправление ситуации",
      "Низкий уровень": "Необходимы серьезные улучшения",
      "Средний уровень": "Есть значительные области для улучшения",
      "Хороший уровень": "Соответствует большинству требований, но есть возможности для улучшения",
      "Отличный уровень": "Полное или почти полное соответствие требованиям",
    }
    return descriptions[category] || ""
  }

  // Функция для получения текста о рейтинге
  const getRankingText = () => {
    if (!ranking) return null

    if (ranking.percentile >= 90) {
      return "Ваш результат превосходит большинство предприятий! Вы в числе лидеров отрасли."
    } else if (ranking.percentile >= 75) {
      return "Ваш результат лучше, чем у большинства предприятий. Отличная работа!"
    } else if (ranking.percentile >= 50) {
      return "Ваш результат выше среднего по отрасли. Хороший показатель!"
    } else if (ranking.percentile >= 25) {
      return "Ваш результат ниже среднего. Есть потенциал для улучшения."
    } else {
      return "Ваш результат ниже большинства предприятий. Рекомендуем серьезно пересмотреть подходы."
    }
  }

  if (loading) {
    return <div className="container mx-auto py-8 px-4 text-center">Загрузка результатов...</div>
  }

  if (error || !result || !company || !checklist) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-red-500 mb-4">{error || "Результаты не найдены"}</div>
        <Link href="/" className="text-brand hover:text-brand-light">
          Вернуться на главную
        </Link>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold">{checklist.title}</h1>
          <p className="text-brand-gray">
            Результаты тестирования для компании: <span className="font-medium">{company.name}</span>
          </p>
          <p className="text-sm text-brand-gray">
            Пройдено: {new Date(result.completed_at).toLocaleDateString()} в{" "}
            {new Date(result.completed_at).toLocaleTimeString()}
          </p>
        </div>

        <Card
          className="mb-8 border-t-8"
          style={{ borderTopColor: getCategoryColor(result.result_category).replace("bg-", "") }}
        >
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">{result.result_category}</CardTitle>
            <CardDescription>{getCategoryDescription(result.result_category)}</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="mb-6">
              <div className="text-5xl font-bold mb-2">{Math.round(result.percentage)}%</div>
              <p className="text-brand-gray">
                {result.positive_answers} из {result.total_questions} вопросов с положительным ответом
              </p>
            </div>

            <div className="w-full bg-gray-200 rounded-full h-4 mb-6">
              <div
                className={`h-4 rounded-full ${getCategoryColor(result.result_category)}`}
                style={{ width: `${result.percentage}%` }}
              ></div>
            </div>

            {ranking && (
              <div className="bg-amber-50 p-4 rounded-lg border border-brand-light mb-6 text-left">
                <h3 className="font-semibold text-brand-darkgray mb-2">Ваше место в рейтинге</h3>
                <p className="text-brand-darkgray mb-2">
                  Ваш результат лучше, чем у <span className="font-bold">{ranking.percentile}%</span> предприятий,
                  прошедших эту диагностику.
                </p>
                <p className="text-brand-darkgray">{getRankingText()}</p>
                <p className="text-xs text-brand-gray mt-2">На основе данных {ranking.totalCompanies} предприятий</p>
              </div>
            )}

            <div className="flex justify-center space-x-4">
              <Link href="/">
                <Button variant="outline">На главную</Button>
              </Link>
              <Link href={`/test/${checklist.number}/${company.id}?reset=true`}>
                <Button className="bg-brand hover:bg-brand-light text-brand-darkgray">Пройти тест заново</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold mb-4">Рекомендации</h2>
          {result.percentage < 60 ? (
            <div>
              <p className="mb-2">
                Ваш результат показывает, что есть значительные области для улучшения. Рекомендуем:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Провести детальный анализ вопросов, на которые были даны отрицательные ответы</li>
                <li>Разработать план корректирующих мероприятий</li>
                <li>Назначить ответственных лиц за внедрение улучшений</li>
                <li>Провести повторное тестирование через 3-6 месяцев</li>
              </ul>
            </div>
          ) : (
            <div>
              <p className="mb-2">Ваш результат показывает хороший уровень соответствия требованиям. Рекомендуем:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Поддерживать текущий уровень и стремиться к дальнейшему совершенствованию</li>
                <li>Обратить внимание на вопросы, на которые были даны отрицательные ответы</li>
                <li>Регулярно проводить внутренний аудит для поддержания высокого уровня</li>
                <li>Провести повторное тестирование через 6-12 месяцев</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
