import { createClient } from "@/utils/supabase/server"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    
    console.log(`🔍 Проверка целостности дерева вопросов для ВСЕХ чеклистов`)
    
    // 1. Получаем все чеклисты
    const { data: checklists, error: checklistsError } = await supabase
      .from('checklists')
      .select('*')
      .order('number')

    if (checklistsError || !checklists) {
      return NextResponse.json({ error: 'Ошибка получения чеклистов', details: checklistsError })
    }

    // 2. Получаем все вопросы
    const { data: allQuestions, error: questionsError } = await supabase
      .from('questions')
      .select('*')
      .order('checklist_number, question_number')

    if (questionsError || !allQuestions) {
      return NextResponse.json({ error: 'Ошибка получения вопросов', details: questionsError })
    }

    const results = []
    let totalIssues = 0

    // Проверяем каждый чеклист
    for (const checklist of checklists) {
      const questions = allQuestions.filter(q => q.checklist_number === checklist.number)
      
      if (questions.length === 0) {
        results.push({
          checklistNumber: checklist.number,
          checklistName: checklist.name,
          status: 'ERROR',
          error: 'Нет вопросов для чеклиста',
          statistics: null,
          issues: []
        })
        totalIssues++
        continue
      }

      // Анализируем структуру
      const rootQuestions = questions.filter(q => !q.parent_question_id)
      const childQuestions = questions.filter(q => q.parent_question_id)
      const parentQuestions = questions.filter(q => q.is_parent)
      const nonParentQuestions = questions.filter(q => !q.is_parent)

      // Проверяем дубликаты номеров вопросов
      const questionNumbers = questions.map(q => q.question_number)
      const duplicates = questionNumbers.filter((num, index) => questionNumbers.indexOf(num) !== index)
      const uniqueDuplicates = [...new Set(duplicates)]

      // Проверяем связи родитель-ребенок
      const brokenLinks = []
      const incorrectParentFlags = []

      for (const child of childQuestions) {
        const parent = questions.find(q => q.uuid === child.parent_question_id)
        if (!parent) {
          brokenLinks.push({
            childId: child.uuid,
            parentId: child.parent_question_id,
            childContent: (child.text || '').substring(0, 50)
          })
        } else if (!parent.is_parent) {
          incorrectParentFlags.push({
            childId: child.uuid,
            parentId: parent.uuid,
            parentContent: (parent.text || '').substring(0, 50)
          })
        }
      }

      // Проверяем группы навигации
      const groups = [...new Set(questions.map(q => q.group_number))].sort((a, b) => a - b)
      const missingGroups = []
      for (let i = 1; i <= Math.max(...groups); i++) {
        if (!groups.includes(i)) {
          missingGroups.push(i)
        }
      }

      // Собираем все проблемы
      const issues = []
      if (uniqueDuplicates.length > 0) {
        issues.push(`Дубликаты номеров вопросов: ${uniqueDuplicates.join(', ')}`)
      }
      if (brokenLinks.length > 0) {
        issues.push(`Сломанные связи родитель-ребенок: ${brokenLinks.length}`)
      }
      if (incorrectParentFlags.length > 0) {
        issues.push(`Неправильные флаги is_parent: ${incorrectParentFlags.length}`)
      }
      if (missingGroups.length > 0) {
        issues.push(`Пропущенные группы: ${missingGroups.join(', ')}`)
      }

      const status = issues.length === 0 ? 'OK' : 'ISSUES'
      if (issues.length > 0) totalIssues++

      results.push({
        checklistNumber: checklist.number,
        checklistName: checklist.name,
        status,
        statistics: {
          totalQuestions: questions.length,
          rootQuestions: rootQuestions.length,
          childQuestions: childQuestions.length,
          parentQuestions: parentQuestions.length,
          nonParentQuestions: nonParentQuestions.length,
          totalGroups: groups.length
        },
        issues,
        details: issues.length > 0 ? {
          questionNumberDuplicates: uniqueDuplicates,
          brokenParentChildLinks: brokenLinks,
          incorrectParentFlags,
          missingGroups
        } : null
      })
    }

    return NextResponse.json({
      summary: {
        totalChecklists: checklists.length,
        checklistsWithIssues: totalIssues,
        checklistsOK: checklists.length - totalIssues
      },
      results
    })

  } catch (error) {
    console.error('Ошибка при проверке дерева вопросов:', error)
    return NextResponse.json({ 
      error: 'Внутренняя ошибка сервера', 
      details: error instanceof Error ? error.message : {}
    })
  }
}