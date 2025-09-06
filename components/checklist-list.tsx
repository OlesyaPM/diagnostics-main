"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  getChecklistUuids,
  getTestResults,
  getTotalQuestions,
  getAnswers,
  getAllResults,
  resetTest,
  getCurrentUser,
  getUserCompanyProfile,
} from "@/app/actions"

interface Checklist {
  number: number
  title: string
  question_count: number
}

interface TestResult {
  percentage: number
  result_category: string
  completed_at: string
  is_completed: boolean
  checklist_uuid: string
}

interface RankingInfo {
  percentile: number
}

// Обновляем интерфейс компонента, добавляя параметр publicMode
export function ChecklistList({
  checklists,
  publicMode = false,
}: {
  checklists: Checklist[]
  publicMode?: boolean
}) {
  const [user, setUser] = useState<any>(null)
  const [companyProfile, setCompanyProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [testResults, setTestResults] = useState<Record<number, TestResult>>({})
  const [testProgress, setTestProgress] = useState<Record<number, number>>({})
  const [rankings, setRankings] = useState<Record<number, RankingInfo>>({})
  const [resetting, setResetting] = useState<Record<number, boolean>>({})
  const [checklistUuids, setChecklistUuids] = useState<Record<number, string>>({})

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Если мы в публичном режиме, не загружаем пользовательские данные
        if (publicMode) {
          setLoading(false)
          return
        }

        // Получаем текущего пользователя с помощью серверного метода
        const userData = await getCurrentUser()
        console.log("ChecklistList: Получен пользователь:", !!userData)
        setUser(userData)

        if (userData) {
          // Получаем профиль компании текущего пользователя с помощью серверного метода
          const profileData = await getUserCompanyProfile(userData.id)
          console.log("ChecklistList: Получен профиль компании:", !!profileData)

          if (profileData) {
            setCompanyProfile(profileData)

            // Получаем UUID чеклистов
            const checklistsData = await getChecklistUuids()

            if (checklistsData && checklistsData.length > 0) {
              // Создаем карту UUID чеклистов по их номерам
              const checklistUuidsMap: Record<number, string> = {}
              checklistsData.forEach((cl) => {
                checklistUuidsMap[cl.number] = cl.uuid
              })
              
              // Сохраняем в состоянии
              setChecklistUuids(checklistUuidsMap)

              // Получаем результаты тестирования для компании
              const resultsData = await getTestResults(profileData.id)

              if (resultsData && resultsData.length > 0) {
                // Группируем результаты по UUID чеклиста, берем только последний результат
                const latestResults: Record<string, TestResult> = {}
                resultsData.forEach((result) => {
                  if (!latestResults[result.checklist_uuid]) {
                    latestResults[result.checklist_uuid] = {
                      percentage: result.percentage,
                      result_category: result.result_category,
                      completed_at: result.completed_at,
                      is_completed: result.is_completed || false,
                      checklist_uuid: result.checklist_uuid,
                    }
                  }
                })

                // Преобразуем результаты в формат по номеру чеклиста
                const resultsByNumber: Record<number, TestResult> = {}
                Object.entries(checklistUuidsMap).forEach(([number, uuid]) => {
                  if (latestResults[uuid]) {
                    resultsByNumber[Number(number)] = latestResults[uuid]
                  }
                })

                setTestResults(resultsByNumber)

                // Получаем рейтинги для каждого чеклиста
                const rankingsByNumber: Record<number, RankingInfo> = {}

                for (const [numberStr, uuid] of Object.entries(checklistUuidsMap)) {
                  const number = Number(numberStr)
                  const result = latestResults[uuid]

                  if (result && result.is_completed) {
                    // Получаем все результаты для этого чеклиста
                    const allResults = await getAllResults(uuid)

                    if (allResults && allResults.length > 1) {
                      // Проверяем, что есть хотя бы 2 результата для сравнения
                      const totalCompanies = allResults.length
                      const companyPercentage = result.percentage

                      // Считаем, сколько компаний имеют результат хуже, чем у текущей
                      const betterThan = allResults.filter((r) => companyPercentage > r.percentage).length

                      // Рассчитываем процентиль
                      const percentile = Math.round((betterThan / totalCompanies) * 100)

                      // Если процентиль равен 0 (нет компаний с худшим результатом), показываем 99%
                      rankingsByNumber[number] = { percentile: percentile > 0 ? percentile : 99 }
                    } else {
                      // Если нет других результатов для сравнения, показываем "лучше 99% предприятий"
                      rankingsByNumber[number] = { percentile: 99 }
                    }
                  }
                }

                setRankings(rankingsByNumber)
              }

              // Получаем прогресс по незавершенным тестам
              const progressByNumber: Record<number, number> = {}

              for (const [numberStr, uuid] of Object.entries(checklistUuidsMap)) {
                const number = Number(numberStr)

                // Получаем общее количество вопросов для чеклиста
                const totalQuestions = await getTotalQuestions(number)

                // Получаем количество отвеченных вопросов
                const answers = await getAnswers(profileData.id, uuid)

                if (totalQuestions && answers) {
                  const progress = Math.round((answers.length / totalQuestions) * 100)
                  progressByNumber[number] = progress
                }
              }

              setTestProgress(progressByNumber)
            }
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [publicMode])

  // Функция для сброса ответов и начала теста заново
  const handleResetTest = async (checklistNumber: number, checklistUuid: string) => {
    if (!companyProfile) return

    setResetting((prev) => ({ ...prev, [checklistNumber]: true }))

    try {
      // Используем серверное действие для сброса теста
      const result = await resetTest(companyProfile.id, checklistUuid)

      if (result.success) {
        // Обновляем состояние
        setTestProgress((prev) => {
          const newProgress = { ...prev }
          delete newProgress[checklistNumber]
          return newProgress
        })

        setTestResults((prev) => {
          const newResults = { ...prev }
          delete newResults[checklistNumber]
          return newResults
        })

        // Перенаправляем на страницу теста с параметром reset=true
        window.location.href = `/test/${checklistNumber}/${companyProfile.id}?reset=true`
      } else {
        console.error("Error resetting test:", result.error)
      }
    } catch (error) {
      console.error("Error resetting test:", error)
    } finally {
      setResetting((prev) => ({ ...prev, [checklistNumber]: false }))
    }
  }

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

  // Компонент скелетона карточки чеклиста
  const ChecklistCardSkeleton = () => (
    <Card className="border border-gray-200 bg-white w-full">
      <div className="flex flex-col md:flex-row md:items-center">
        <div className="md:w-1/3 p-6">
          <Skeleton className="h-6 w-3/4 mb-2" />
          <Skeleton className="h-4 w-1/2" />
        </div>

        <div className="md:w-1/3 p-6 border-t md:border-t-0 md:border-l border-gray-200">
          <Skeleton className="h-5 w-2/3 mb-2" />
          <div className="mt-2">
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
          <Skeleton className="h-4 w-1/2 mt-2" />
        </div>

        <div className="md:w-1/3 p-6 border-t md:border-t-0 md:border-l border-gray-200 flex items-center justify-center">
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
      </div>
    </Card>
  )

  if (loading && !publicMode) {
    return (
      <div className="grid grid-cols-1 gap-6 w-full max-w-4xl mx-auto">
        <ChecklistCardSkeleton />
        <ChecklistCardSkeleton />
        <ChecklistCardSkeleton />
      </div>
    )
  }

  // Обновляем условие отображения сообщения о создании профиля
  return (
    <div className="space-y-8">
      {user && !companyProfile && !publicMode && (
        <div className="grid grid-cols-1 gap-6 w-full max-w-4xl mx-auto">
          <Card className="border border-brand-light bg-amber-50">
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-2 text-brand-darkgray">Создайте профиль компании</h2>
              <p className="text-brand-darkgray mb-4">
                Для прохождения диагностики необходимо создать профиль вашей компании.
              </p>
              <Link
                href="/company-new"
                className="bg-brand hover:bg-brand-light text-brand-darkgray px-4 py-2 rounded-md transition-colors inline-block"
              >
                Создать профиль компании
              </Link>
            </div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 w-full max-w-4xl mx-auto">
        {checklists.length === 0 ? (
          <p className="text-center col-span-full text-brand-darkgray">Чеклисты не найдены</p>
        ) : (
          checklists.map((checklist) => {
            const hasResult = testResults[checklist.number] !== undefined
            const result = testResults[checklist.number]
            const isCompleted = result?.is_completed || false
            const hasProgress = testProgress[checklist.number] > 0
            const progress = testProgress[checklist.number] || 0
            const ranking = rankings[checklist.number]

            // Получаем UUID чеклиста из карты UUID или из результата
            const checklistUuid = checklistUuids[checklist.number] || (result ? result.checklist_uuid : "")

            // Публичный режим - упрощенное отображение для неавторизованных пользователей
            if (publicMode) {
              return (
                <Card key={checklist.number} className="border border-gray-200 bg-white">
                  <div className="flex flex-col md:flex-row md:items-center">
                    <div className="md:w-2/3 p-6">
                      <h3 className="text-xl font-semibold text-brand-darkgray">{checklist.title}</h3>
                      <p className="text-sm text-brand-gray mt-1">{checklist.question_count} вопросов</p>
                      <p className="text-sm text-brand-gray mt-2">
                        Пройдите этот чеклист, чтобы оценить соответствие вашей организации требованиям охраны труда.
                      </p>
                    </div>

                    <div className="md:w-1/3 p-6 border-t md:border-t-0 md:border-l border-gray-200 flex items-center justify-center">
                      <Link
                        href="/dashboard"
                        className="text-sm bg-brand hover:bg-brand-light text-brand-darkgray px-4 py-2 rounded text-center w-full block"
                      >
                        Начать диагностику
                      </Link>
                    </div>
                  </div>
                </Card>
              )
            }

            return (
              <Card
                key={checklist.number}
                className={`border border-gray-200 bg-white ${hasResult && isCompleted ? "border-l-4" : ""}`}
                style={
                  hasResult && isCompleted
                    ? { borderLeftColor: getCategoryColor(result.result_category).replace("bg-", "") }
                    : {}
                }
              >
                <div className="flex flex-col md:flex-row md:items-center">
                  <div className="md:w-1/3 p-6">
                    <h3 className="text-xl font-semibold text-brand-darkgray">{checklist.title}</h3>
                    <p className="text-sm text-brand-gray mt-1">{checklist.question_count} вопросов</p>
                  </div>

                  <div className="md:w-1/3 p-6 border-t md:border-t-0 md:border-l border-gray-200">
                    {user && companyProfile ? (
                      <>
                        {hasResult && isCompleted ? (
                          <div>
                            <div className="flex justify-between items-center">
                              <p className="font-medium text-brand-darkgray">{result.result_category}</p>
                              <span className="text-sm font-medium">{Math.round(result.percentage)}%</span>
                            </div>
                            <div className="mt-2">
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full ${getCategoryColor(result.result_category)}`}
                                  style={{ width: `${result.percentage}%` }}
                                ></div>
                              </div>
                            </div>
                            {ranking && (
                              <p className="text-xs font-medium text-brand-gray mt-2">
                                Лучше {ranking.percentile}% предприятий
                              </p>
                            )}
                          </div>
                        ) : hasProgress && !isCompleted ? (
                          <div>
                            <p className="font-medium text-brand-darkgray">Тест начат</p>
                            <div className="flex items-center mt-2">
                              <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                                <div className="h-2 rounded-full bg-brand" style={{ width: `${progress}%` }}></div>
                              </div>
                              <span className="text-sm font-medium">{progress}%</span>
                            </div>
                          </div>
                        ) : (
                          <p className="text-brand-gray">Тест еще не пройден</p>
                        )}
                      </>
                    ) : (
                      <p className="text-brand-gray">Войдите, чтобы пройти тест</p>
                    )}
                  </div>

                  <div className="md:w-1/3 p-6 border-t md:border-t-0 md:border-l border-gray-200 flex items-center justify-center">
                    {user && companyProfile ? (
                      <div className="w-full">
                        {hasProgress && !isCompleted ? (
                          <div className="flex flex-col sm:flex-row gap-2 w-full">
                            <Link
                              href={`/test/${checklist.number}/${companyProfile.id}`}
                              className="text-sm bg-brand hover:bg-brand-light text-brand-darkgray px-4 py-2 rounded text-center flex-1"
                            >
                              Продолжить
                            </Link>
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => handleResetTest(checklist.number, checklistUuid)}
                              disabled={resetting[checklist.number]}
                            >
                              {resetting[checklist.number] ? "Сброс..." : "Пройти заново"}
                            </Button>
                          </div>
                        ) : (
                          <Link
                            href={
                              hasResult && isCompleted
                                ? `/test/${checklist.number}/${companyProfile.id}?reset=true`
                                : `/test/${checklist.number}/${companyProfile.id}`
                            }
                            className="text-sm bg-brand hover:bg-brand-light text-brand-darkgray px-4 py-2 rounded text-center w-full block"
                          >
                            {hasResult && isCompleted ? "Пройти заново" : "Начать диагностику"}
                          </Link>
                        )}
                      </div>
                    ) : (
                      <Link
                        href="/auth/step-login"
                        className="text-sm bg-brand hover:bg-brand-light text-brand-darkgray px-4 py-2 rounded text-center w-full block"
                      >
                        Начать диагностику
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}

export default ChecklistList
