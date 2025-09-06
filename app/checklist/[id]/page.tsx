import { createClient } from "@/utils/supabase/server"
import QuestionPagination from "@/components/question-pagination"
import { notFound } from "next/navigation"
import Link from "next/link"

export default async function ChecklistPage({ params }: { params: { id: string } }) {
  const supabase = createClient()
  const { id } = params

  // Получаем информацию о чеклисте, используя number вместо id
  const { data: checklist, error: checklistError } = await supabase
    .from("checklists")
    .select("*")
    .eq("number", id)
    .single()

  if (checklistError || !checklist) {
    console.error("Error fetching checklist:", checklistError)
    notFound()
  }

  // Получаем все вопросы для этого чеклиста по checklist_number
  const { data: questions, error: questionsError } = await supabase
    .from("questions")
    .select("*")
    .eq("checklist_number", checklist.number)
    .order("question_number", { ascending: true })

  if (questionsError) {
    console.error("Error fetching questions:", questionsError)
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Link href="/" className="text-blue-600 hover:text-blue-800 flex items-center">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mr-2"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
          Назад к списку чеклистов
        </Link>
      </div>

      <h1 className="text-3xl font-bold mb-4 text-gray-900">{checklist.title}</h1>
      <p className="text-gray-700 mb-8 text-lg">Чеклист №{checklist.number}</p>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <QuestionPagination questions={questions || []} />
      </div>
    </div>
  )
}
