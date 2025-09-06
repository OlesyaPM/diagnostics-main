"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import QuestionWithChildren from "@/components/question-with-children"

interface Question {
  id: string
  uuid: string
  checklist_number: number
  question_number: string
  parent_uuid: string | null
  question_text: string
  legal_acts?: string
  garant_links?: string
  created_at: string
  is_parent?: boolean
}

export default function QuestionPagination({ questions }: { questions: Question[] }) {
  const [currentPage, setCurrentPage] = useState(0)
  const [rootQuestions, setRootQuestions] = useState<Question[]>([])

  useEffect(() => {
    // Получаем только корневые вопросы (первого уровня)
    // Корневые вопросы - это те, у которых нет родителя и номер вопроса не содержит точек
    // или те, которые являются началом группы (например, "23")
    const extractRootNumber = (questionNumber: string) => {
      return questionNumber.split(".")[0]
    }

    // Группируем вопросы по корневому номеру
    const questionGroups: Record<string, Question[]> = {}

    questions.forEach((question) => {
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
  }, [questions])

  const totalPages = rootQuestions.length

  const handlePrevPage = () => {
    setCurrentPage((prev) => (prev > 0 ? prev - 1 : prev))
  }

  const handleNextPage = () => {
    setCurrentPage((prev) => (prev < totalPages - 1 ? prev + 1 : prev))
  }

  if (rootQuestions.length === 0) {
    return <p className="text-center">Вопросы не найдены</p>
  }

  const currentQuestion = rootQuestions[currentPage]

  return (
    <div className="flex flex-col items-center">
      <QuestionWithChildren question={currentQuestion} allQuestions={questions} />

      <div className="flex justify-between items-center w-full max-w-md mt-8">
        <Button
          onClick={handlePrevPage}
          disabled={currentPage === 0}
          variant="outline"
          className="bg-white text-brand-darkgray border border-gray-300 hover:bg-gray-100"
        >
          Предыдущий
        </Button>
        <span className="py-2 text-brand-darkgray">
          {currentPage + 1} из {totalPages}
        </span>
        <Button
          onClick={handleNextPage}
          disabled={currentPage === totalPages - 1}
          variant="outline"
          className="bg-white text-brand-darkgray border border-gray-300 hover:bg-gray-100"
        >
          Следующий
        </Button>
      </div>
    </div>
  )
}
