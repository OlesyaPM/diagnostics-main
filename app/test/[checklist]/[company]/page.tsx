"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { getCompanyProfile, getChecklist, getQuestions, getAnswers, deleteAnswers, saveAnswer, submitTestResults, getCurrentSession } from "@/app/actions"

// Update the Question interface to match the actual database schema
interface Question {
  uuid: string
  checklist_uuid: string
  checklist_number: number
  question_number: string
  parent_uuid: string | null
  question_text: string
  legal_acts?: string
  garant_links?: string
  is_parent: boolean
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

interface Answer {
  question_id: string
  is_positive: boolean
}

// Update all references from question.id to question.uuid in the NestedQuestions component
function NestedQuestions({
  questions,
  allQuestions,
  answers,
  handleAnswer,
  level = 0,
}: {
  questions: Question[]
  allQuestions: Question[]
  answers: Record<string, Answer>
  handleAnswer: (questionId: string, isPositive: boolean) => void
  level?: number
}) {
  if (questions.length === 0) return null

  return (
    <div className={`mt-4 space-y-4 ${level > 0 ? "pl-4 border-l-4 border-l-brand" : ""}`}>
      {questions.map((question) => {
        // Находим дочерние вопросы для текущего вопроса
        const children = allQuestions.filter((q) => q.parent_uuid === question.uuid)

        // Сортируем по номеру вопроса
        const sortedChildren = children.sort((a, b) => {
          const aNum = a.question_number.toString().split(".").map(Number)
          const bNum = b.question_number.toString().split(".").map(Number)

          for (let i = 0; i < Math.max(aNum.length, bNum.length); i++) {
            const aVal = i < aNum.length ? aNum[i] : 0
            const bVal = i < bNum.length ? bNum[i] : 0
            if (aVal !== bVal) return aVal - bVal
          }
          return 0
        })

        return (
          <div key={question.uuid} className={level > 0 ? "mt-4" : ""}>
            {/* Отображаем вопрос только если он не является просто структурным элементом (is_parent) 
                или если у него нет дочерних элементов */}
            {(!question.is_parent || sortedChildren.length === 0) && (
              <div className={level > 0 ? "mb-4" : ""}>
                <p className="font-medium mb-2">
                  {question.question_number}. {question.question_text}
                </p>

                {/* Показываем радио-кнопки ответа только если вопрос не родительский */}
                {!question.is_parent && (
                  <div className="mt-4">
                    <RadioGroup
                      value={answers[question.uuid]?.is_positive ? "yes" : answers[question.uuid] ? "no" : ""}
                      onValueChange={(value) => handleAnswer(question.uuid, value === "yes")}
                      className="space-y-3 w-full"
                    >
                      <div
                        onClick={() => handleAnswer(question.uuid, true)}
                        className={`border rounded-md p-3 transition-colors cursor-pointer ${
                          answers[question.uuid]?.is_positive
                            ? "border-brand bg-amber-50"
                            : "border-gray-200 hover:border-brand-light"
                        }`}
                      >
                        <RadioGroupItem value="yes" id={`${question.uuid}-yes`} className="hidden" />
                        <Label htmlFor={`${question.uuid}-yes`} className="flex items-center w-full font-medium">
                          <div
                            className={`w-5 h-5 rounded-full border mr-2 flex items-center justify-center ${
                              answers[question.uuid]?.is_positive ? "border-brand bg-brand" : "border-gray-300"
                            }`}
                          >
                            {answers[question.uuid]?.is_positive && (
                              <div className="w-2.5 h-2.5 rounded-full bg-white"></div>
                            )}
                          </div>
                          Да
                        </Label>
                      </div>

                      <div
                        onClick={() => handleAnswer(question.uuid, false)}
                        className={`border rounded-md p-3 transition-colors cursor-pointer ${
                          answers[question.uuid] && !answers[question.uuid].is_positive
                            ? "border-brand bg-amber-50"
                            : "border-gray-200 hover:border-brand-light"
                        }`}
                      >
                        <RadioGroupItem value="no" id={`${question.uuid}-no`} className="hidden" />
                        <Label htmlFor={`${question.uuid}-no`} className="flex items-center w-full font-medium">
                          <div
                            className={`w-5 h-5 rounded-full border mr-2 flex items-center justify-center ${
                              answers[question.uuid] && !answers[question.uuid].is_positive
                                ? "border-brand bg-brand"
                                : "border-gray-300"
                            }`}
                          >
                            {answers[question.uuid] && !answers[question.uuid].is_positive && (
                              <div className="w-2.5 h-2.5 rounded-full bg-white"></div>
                            )}
                          </div>
                          Нет
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                )}

                {question.legal_acts && (
                  <div className="mt-2 text-sm text-brand-gray p-3 bg-gray-50 rounded-md">
                    <p>{question.legal_acts}</p>
                  </div>
                )}
              </div>
            )}

            {/* Если это просто структурный элемент с дочерними элементами, показываем только заголовок */}
            {question.is_parent && sortedChildren.length > 0 && (
              <div className="mb-3">
                <p className="font-medium text-brand-gray">
                  {question.question_number}. {question.question_text}
                </p>
              </div>
            )}

            {/* Рекурсивно отображаем дочерние вопросы */}
            {sortedChildren.length > 0 && (
              <NestedQuestions
                questions={sortedChildren}
                allQuestions={allQuestions}
                answers={answers}
                handleAnswer={handleAnswer}
                level={level + 1}
              />
            )}

            {level > 0 && questions.indexOf(question) < questions.length - 1 && <hr className="my-4 border-gray-200" />}
          </div>
        )
      })}
    </div>
  )
}

export default function TestPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const checklistNumber = params?.checklist as string
  const companyId = params?.company as string
  const resetParam = searchParams.get("reset")

  const [user, setUser] = useState<any>(null)
  const [checklist, setChecklist] = useState<Checklist | null>(null)
  const [company, setCompany] = useState<CompanyProfile | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [rootQuestions, setRootQuestions] = useState<Question[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [loading, setLoading] = useState(true)
  const [savingAnswer, setSavingAnswer] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [totalNonParentQuestions, setTotalNonParentQuestions] = useState(0)
  const [answeredQuestions, setAnsweredQuestions] = useState(0)

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Use server-side authentication
        const session = await getCurrentSession()

        if (!session) {
          console.log("User not authenticated, redirecting to login page")
          // Use a more gentle approach to redirection
          setTimeout(() => {
            router.push("/auth/step-login")
          }, 500)
          return
        }

        // Set the user from the session
        setUser(session.user)

        // Получаем информацию о чеклисте, включая UUID
        const checklistData = await getChecklist(checklistNumber)

        if (!checklistData) {
          throw new Error("Чеклист не найден")
        }

        setChecklist(checklistData)

        // Получаем информацию о компании
        const companyData = await getCompanyProfile(companyId)

        if (!companyData) {
          throw new Error("Компания не найдена")
        }

        setCompany(companyData)

        // Проверяем, принадлежит ли компания текущему пользователю
        if (companyData.user_id !== session.user.id) {
          setError("У вас нет доступа к тестированию этой компании")
          setLoading(false)
          return
        }

        setCompany(companyData)

        // Получаем все вопросы для этого чеклиста
        const questionsData = await getQuestions(checklistNumber, checklistData.uuid)

        if (!questionsData || questionsData.length === 0) {
          throw new Error("Вопросы не найдены")
        }

        setQuestions(questionsData)

        // Подсчитываем общее количество всех вопросов (включая родительские)
        setTotalNonParentQuestions(questionsData.length)

        // Получаем корневые вопросы (первого уровня)
        const extractRootNumber = (questionNumber: string) => {
          return questionNumber.split(".")[0]
        }

        // Группируем вопросы по корневому номеру
        const questionGroups: Record<string, Question[]> = {}

        questionsData.forEach((question) => {
          const rootNumber = extractRootNumber(question.question_number)
          if (!questionGroups[rootNumber]) {
            questionGroups[rootNumber] = []
          }
          questionGroups[rootNumber].push(question)
        })

        // Находим главный вопрос для каждой группы
        const roots: Question[] = []

        Object.keys(questionGroups).forEach((rootNumber) => {
          // Ищем вопрос с точным номером, соответствующим корневому номеру
          const exactMatch = questionGroups[rootNumber].find((q) => q.question_number === rootNumber)

          if (exactMatch) {
            roots.push(exactMatch)
          } else {
            // Если точного совпадения нет, берем первый вопрос из группы
            // и помечаем его как корневой
            const firstInGroup = questionGroups[rootNumber][0]
            roots.push(firstInGroup)
          }
        })

        // Сортируем корневые вопросы по номеру
        const sortedRoots = roots.sort((a, b) => {
          const aNum = Number.parseInt(extractRootNumber(a.question_number))
          const bNum = Number.parseInt(extractRootNumber(b.question_number))
          return aNum - bNum
        })

        setRootQuestions(sortedRoots)

        // Если параметр reset=true, удаляем существующие ответы и не загружаем их
        if (resetParam === "true") {
          // Удаляем все существующие ответы для этой компании и чеклиста
          try {
            await deleteAnswers(companyId, checklistData.uuid)
            console.log("Existing answers deleted for reset")
            // Сбрасываем состояние
            setAnswers({})
            setAnsweredQuestions(0)
            setCurrentQuestionIndex(0)
          } catch (error) {
            console.error("Error deleting existing answers:", error)
          }
        } else {
          // Проверяем, есть ли уже ответы для этой компании и чеклиста
          const existingAnswers = await getAnswers(companyId, checklistData.uuid)

          if (existingAnswers && existingAnswers.length > 0) {
            // Преобразуем массив ответов в объект для удобства использования
            const answersObj: Record<string, Answer> = {}
            existingAnswers.forEach((answer) => {
              // Находим вопрос по его UUID
              const question = questionsData.find((q) => q.uuid === answer.question_id)
              if (question) {
                answersObj[question.uuid] = {
                  question_id: question.uuid,
                  is_positive: answer.is_positive,
                }
              }
            })
            setAnswers(answersObj)

            // Подсчитываем количество отвеченных вопросов (среди всех вопросов)
            const answeredCount = Object.keys(answersObj).filter((uuid) => {
              const question = questionsData.find((q) => q.uuid === uuid)
              return question !== undefined
            }).length

            setAnsweredQuestions(answeredCount)

            // Находим последний отвеченный вопрос и устанавливаем индекс
            if (answeredCount > 0) {
              // Находим максимальный индекс группы, где есть хотя бы один ответ
              let maxAnsweredIndex = 0
              sortedRoots.forEach((question, index) => {
                // Получаем все вопросы, относящиеся к этому корневому вопросу
                const rootNumber = extractRootNumber(question.question_number)
                const relatedQuestions = questionGroups[rootNumber] || []

                // Проверяем, есть ли хотя бы один ответ в этой группе
                const hasAnyAnswer = relatedQuestions.some(q => answersObj[q.uuid])

                if (hasAnyAnswer) {
                  maxAnsweredIndex = Math.max(maxAnsweredIndex, index)
                }
              })

              // Устанавливаем текущий индекс на последнюю завершенную группу
              setCurrentQuestionIndex(maxAnsweredIndex)
            }
          }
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
  }, [checklistNumber, companyId, router, resetParam])

  // Функция для получения всех вопросов, относящихся к текущему корневому вопросу
  const getAllRelatedQuestions = (rootQuestion: Question) => {
    if (!rootQuestion || !checklist) return []

    // Получаем корневой номер (например, из "23.1" получаем "23")
    const rootNumber = rootQuestion.question_number.split(".")[0]

    // Возвращаем все вопросы, у которых номер начинается с того же корневого номера
    // И которые относятся к текущему чеклисту
    const related = questions.filter((q) => {
      const qRootNumber = q.question_number.split(".")[0]
      return qRootNumber === rootNumber && q.checklist_uuid === checklist.uuid
    })

    return related
  }

  // Обновляем счетчик отвеченных вопросов при изменении ответов
  useEffect(() => {
    // Считаем отвеченные вопросы среди всех вопросов (включая родительские)
    const answeredCount = Object.keys(answers).filter((uuid) => {
      const question = questions.find((q) => q.uuid === uuid)
      return question !== undefined
    }).length

    setAnsweredQuestions(answeredCount)
  }, [answers, questions])

  const getCurrentQuestion = () => {
    return rootQuestions[currentQuestionIndex] || null
  }

  const handleAnswer = async (questionId: string, isPositive: boolean) => {
    if (!checklist || savingAnswer) return

    setSavingAnswer(true)

    try {
      // Обновляем локальное состояние
      setAnswers((prev) => ({
        ...prev,
        [questionId]: {
          question_id: questionId,
          is_positive: isPositive,
        },
      }))

      // Сохраняем ответ в базу данных через серверное действие
      if (companyId && checklist.uuid) {
        await saveAnswer({
          companyId,
          checklistUuid: checklist.uuid,
          questionId,
          isPositive,
        })
      }
    } catch (err: any) {
      console.error("Error saving answer:", err)
      // Можно добавить уведомление пользователю о проблеме с сохранением
    } finally {
      setSavingAnswer(false)
    }
  }

  const handleNext = () => {
    if (currentQuestionIndex < rootQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
    }
  }

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1)
    }
  }

  // Проверяем, можно ли перейти к следующему вопросу
  const canProceedToNext = () => {
    const currentQuestion = getCurrentQuestion()
    if (!currentQuestion || !checklist) return false

    // Получаем все вопросы, относящиеся к текущему корневому вопросу
    const relatedQuestions = getAllRelatedQuestions(currentQuestion)

    // Фильтруем только те вопросы, которые не являются родительскими (структурными)
    const nonParentRelatedQuestions = relatedQuestions.filter((q) => !q.is_parent)

    // Если нет вопросов, требующих ответа, разрешаем переход
    if (nonParentRelatedQuestions.length === 0) return true

    // Проверяем, есть ли ответы на все не-родительские вопросы
    const allAnswered = nonParentRelatedQuestions.every((q) => answers[q.uuid] !== undefined)

    return allAnswered
  }

  // Проверяем, все ли вопросы отвечены для завершения теста
  const allRequiredQuestionsAnswered = () => {
    // Получаем все вопросы, которые не являются родительскими
    const nonParentQuestions = questions.filter((q) => !q.is_parent)

    // Проверяем, есть ли ответы на все не-родительские вопросы
    return nonParentQuestions.every((q) => !!answers[q.uuid])
  }

  const handleSubmit = async () => {
    if (submitting || !checklist) return
    setSubmitting(true)
    setError(null)

    try {
      // Подсчитываем результаты, исключая родительские вопросы
      const nonParentQuestions = questions.filter((q) => !q.is_parent)
      const totalQuestions = nonParentQuestions.length

      // Считаем только положительные ответы на вопросы, которые не являются родительскими
      const positiveAnswers = Object.entries(answers).filter(([uuid, answer]) => {
        const question = nonParentQuestions.find((q) => q.uuid === uuid)
        return question && answer.is_positive
      }).length

      const percentage = (positiveAnswers / totalQuestions) * 100

      // Определяем категорию результата
      let resultCategory = ""
      if (percentage <= 20) resultCategory = "Критический уровень"
      else if (percentage <= 40) resultCategory = "Низкий уровень"
      else if (percentage <= 60) resultCategory = "Средний уровень"
      else if (percentage <= 80) resultCategory = "Хороший уровень"
      else resultCategory = "Отличный уровень"

      // Сохраняем результат тестирования через серверное действие
      const result = await submitTestResults({
        companyId,
        checklistUuid: checklist.uuid,
        positiveAnswers,
        totalQuestions,
        percentage,
        resultCategory,
      })

      if (!result.success) {
        throw new Error(result.error)
      }

      // Перенаправляем на страницу результатов
      router.push(`/result/${checklistNumber}/${companyId}`)
    } catch (err: any) {
      console.error("Error submitting test:", err)
      setError(err.message || "Произошла ошибка при сохранении результатов")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="container mx-auto py-8 px-4 text-center">Загрузка...</div>
  }

  if (error || !checklist || !company) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-red-500 mb-4">{error || "Данные не найдены"}</div>
      </div>
    )
  }

  const currentQuestion = getCurrentQuestion()
  const isLastQuestion = currentQuestionIndex === rootQuestions.length - 1
  


  // Получаем все вопросы, относящиеся к текущему корневому вопросу
  const relatedQuestions = currentQuestion ? getAllRelatedQuestions(currentQuestion) : []

  // Получаем прямые дочерние вопросы текущего вопроса
  const childQuestions = currentQuestion ? questions.filter((q) => q.parent_uuid === currentQuestion.uuid) : []

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12 mt-6 px-4">
          <h1 className="text-2xl font-bold">{checklist.title}</h1>
        </div>

        <div className="mb-4 bg-gray-100 rounded-full h-2.5">
          <div
            className="bg-brand h-2.5 rounded-full"
            style={{ width: `${(answeredQuestions / totalNonParentQuestions) * 100}%` }}
          ></div>
        </div>
        <div className="text-center mb-6">
          <p className="text-lg font-medium text-brand-dark mb-1">
            Шаг {currentQuestionIndex + 1} из {rootQuestions.length}
          </p>
          <p className="text-sm text-brand-gray">
            Отвечено на {answeredQuestions} из {totalNonParentQuestions} вопросов
          </p>
        </div>

        {currentQuestion && (
          <div className="flex flex-col md:flex-row gap-6">
            {/* Боковая часть с основанием (1/4 ширины) */}
            <div className="w-full md:w-1/4">
              <Card className="border border-gray-300 shadow-sm h-full">
                <CardContent className="p-4 bg-white text-brand-darkgray">
                  <h3 className="font-semibold mb-3 text-brand-gray">Основание:</h3>

                  {currentQuestion.legal_acts && (
                    <div className="text-sm text-brand-gray">
                      <p>{currentQuestion.legal_acts}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Основная часть с вопросом (3/4 ширины) */}
            <div className="w-full md:w-3/4">
              <Card className="mb-6 border border-gray-300 shadow-sm h-full">
                <CardContent className="space-y-4 p-6 bg-white text-brand-darkgray">
                  <p className="text-lg font-medium">
                    {currentQuestion.question_number}. {currentQuestion.question_text}
                  </p>

                  {/* Показываем радио-кнопки ответа только если вопрос не родительский */}
                  {!currentQuestion.is_parent && (
                    <div className="mt-6">
                      <RadioGroup
                        value={
                          answers[currentQuestion.uuid]?.is_positive ? "yes" : answers[currentQuestion.uuid] ? "no" : ""
                        }
                        onValueChange={(value) => handleAnswer(currentQuestion.uuid, value === "yes")}
                        className="space-y-3 w-full"
                      >
                        <div
                          onClick={() => handleAnswer(currentQuestion.uuid, true)}
                          className={`border rounded-md p-3 transition-colors cursor-pointer ${
                            answers[currentQuestion.uuid]?.is_positive
                              ? "border-brand bg-amber-50"
                              : "border-gray-200 hover:border-brand-light"
                          }`}
                        >
                          <RadioGroupItem value="yes" id={`${currentQuestion.uuid}-yes`} className="hidden" />
                          <Label
                            htmlFor={`${currentQuestion.uuid}-yes`}
                            className="flex items-center w-full font-medium"
                          >
                            <div
                              className={`w-5 h-5 rounded-full border mr-2 flex items-center justify-center ${
                                answers[currentQuestion.uuid]?.is_positive ? "border-brand bg-brand" : "border-gray-300"
                              }`}
                            >
                              {answers[currentQuestion.uuid]?.is_positive && (
                                <div className="w-2.5 h-2.5 rounded-full bg-white"></div>
                              )}
                            </div>
                            Да
                          </Label>
                        </div>

                        <div
                          onClick={() => handleAnswer(currentQuestion.uuid, false)}
                          className={`border rounded-md p-3 transition-colors cursor-pointer ${
                            answers[currentQuestion.uuid] && !answers[currentQuestion.uuid].is_positive
                              ? "border-brand bg-amber-50"
                              : "border-gray-200 hover:border-brand-light"
                          }`}
                        >
                          <RadioGroupItem value="no" id={`${currentQuestion.uuid}-no`} className="hidden" />
                          <Label
                            htmlFor={`${currentQuestion.uuid}-no`}
                            className="flex items-center w-full font-medium"
                          >
                            <div
                              className={`w-5 h-5 rounded-full border mr-2 flex items-center justify-center ${
                                answers[currentQuestion.uuid] && !answers[currentQuestion.uuid].is_positive
                                  ? "border-brand bg-brand"
                                  : "border-gray-300"
                              }`}
                            >
                              {answers[currentQuestion.uuid] && !answers[currentQuestion.uuid].is_positive && (
                                <div className="w-2.5 h-2.5 rounded-full bg-white"></div>
                              )}
                            </div>
                            Нет
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>
                  )}

                  {/* Вложенные вопросы */}
                  {childQuestions.length > 0 && (
                    <NestedQuestions
                      questions={childQuestions}
                      allQuestions={questions}
                      answers={answers}
                      handleAnswer={handleAnswer}
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        <div className="flex justify-between mt-8">
          <Button onClick={handlePrev} disabled={currentQuestionIndex === 0} variant="outline">
            Предыдущий
          </Button>
          {isLastQuestion ? (
            <Button
              onClick={handleSubmit}
              disabled={!allRequiredQuestionsAnswered() || submitting}
              className="bg-brand hover:bg-brand-light text-brand-darkgray"
            >
              {submitting ? "Сохранение..." : "Завершить тестирование"}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={!canProceedToNext()}
              className="bg-brand hover:bg-brand-light text-brand-darkgray"
            >
              Следующий
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
