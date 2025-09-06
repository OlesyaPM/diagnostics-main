"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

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

// Рекурсивный компонент для отображения вложенных вопросов
function NestedQuestions({
  questions,
  allQuestions,
  level = 0,
}: {
  questions: Question[]
  allQuestions: Question[]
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
          <div key={question.id} className={level > 0 ? "mt-4" : ""}>
            {/* Отображаем вопрос только если он не является просто структурным элементом (is_parent) 
                или если у него нет дочерних элементов */}
            {(!question.is_parent || sortedChildren.length === 0) && (
              <div className={level > 0 ? "mb-4" : ""}>
                <p className="font-medium mb-2">
                  {question.question_number}. {question.question_text}
                </p>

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
              <NestedQuestions questions={sortedChildren} allQuestions={allQuestions} level={level + 1} />
            )}

            {level > 0 && questions.indexOf(question) < questions.length - 1 && <hr className="my-4 border-gray-200" />}
          </div>
        )
      })}
    </div>
  )
}

export default function QuestionWithChildren({
  question,
  allQuestions,
}: {
  question: Question
  allQuestions: Question[]
}) {
  const [childQuestions, setChildQuestions] = useState<Question[]>([])

  useEffect(() => {
    // Находим прямые дочерние вопросы для текущего вопроса
    const children = allQuestions.filter((q) => q.parent_uuid === question.uuid)

    // Сортируем по номеру вопроса
    const sortedChildren = children.sort((a, b) => {
      // Преобразуем строки с номерами вопросов в числа для сравнения
      const aNum = a.question_number.toString().split(".").map(Number)
      const bNum = b.question_number.toString().split(".").map(Number)

      for (let i = 0; i < Math.max(aNum.length, bNum.length); i++) {
        const aVal = i < aNum.length ? aNum[i] : 0
        const bVal = i < bNum.length ? bNum[i] : 0
        if (aVal !== bVal) return aVal - bVal
      }
      return 0
    })

    setChildQuestions(sortedChildren)
  }, [question, allQuestions])

  // Попытка распарсить JSON массив garant_links
  const garantLinks = (() => {
    try {
      return question.garant_links ? JSON.parse(question.garant_links) : []
    } catch (e) {
      return []
    }
  })()

  return (
    <div className="w-full max-w-3xl">
      <Card className="mb-6 border border-gray-300 shadow-sm">
        <CardHeader className="bg-gray-50 border-b border-gray-200">
          <CardTitle className="text-xl text-brand-darkgray">Вопрос {question.question_number}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-6 bg-white text-brand-darkgray">
          <p className="text-lg">{question.question_text}</p>

          {question.legal_acts && (
            <div className="mt-4 text-sm text-brand-gray p-4 bg-gray-50 rounded-md">
              <h4 className="font-semibold mb-1">Правовые акты:</h4>
              <p>{question.legal_acts}</p>
            </div>
          )}

          {garantLinks.length > 0 && (
            <div className="mt-4 text-sm">
              <h4 className="font-semibold mb-1 text-brand-darkgray">Ссылки:</h4>
              <ul className="list-disc pl-5">
                {garantLinks.map((link: string, index: number) => (
                  <li key={index}>
                    <a href={link} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {childQuestions.length > 0 && (
        <div className="mt-4">
          <NestedQuestions questions={childQuestions} allQuestions={allQuestions} />
        </div>
      )}
    </div>
  )
}
