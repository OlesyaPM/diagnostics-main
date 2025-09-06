"use server"

import { createClient, resetRequestClient } from "@/utils/supabase/server"
import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"

// Создаем кэш для отслеживания недавних запросов верификации
// Используем Map вместо объекта для автоматической очистки памяти
const recentVerifications = new Map<string, { success: boolean; error?: string; timestamp: number }>()

// Создаем кэш для отслеживания недавних запросов на отправку OTP
const recentOTPRequests = new Map<string, { success: boolean; error?: string; timestamp: number }>()

// Функция для очистки старых записей из кэша (старше 10 секунд)
function cleanupCaches() {
  const now = Date.now()

  // Очищаем кэш верификаций
  for (const [key, value] of recentVerifications.entries()) {
    if (now - value.timestamp > 10000) {
      recentVerifications.delete(key)
    }
  }

  // Очищаем кэш запросов OTP
  for (const [key, value] of recentOTPRequests.entries()) {
    if (now - value.timestamp > 10000) {
      recentOTPRequests.delete(key)
    }
  }
}

// Периодически очищаем кэши
setInterval(cleanupCaches, 30000)

// Функция для создания уникального идентификатора запроса
function generateRequestId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

// Функция для проверки, был ли запрос уже обработан
async function isRequestProcessed(requestId: string) {
  const cookieStore = await cookies()
  const processedRequests = cookieStore.get("processed_requests")?.value || ""
  return processedRequests.includes(requestId)
}

// Функция для маркировки запроса как обработанного
function markRequestAsProcessed(requestId: string) {
  const cookieStore = cookies()
  const processedRequests = cookieStore.get("processed_requests")?.value || ""
  const updatedRequests = processedRequests ? `${processedRequests},${requestId}` : requestId

  // Ограничиваем длину строки, чтобы избежать слишком больших cookie
  const limitedRequests = updatedRequests.split(",").slice(-20).join(",")

  cookieStore.set("processed_requests", limitedRequests, {
    maxAge: 60, // Храним 1 минуту
    path: "/",
  })
}

// Аутентификация
export async function getCurrentUser() {
  try {
    const supabase = createClient()
    const { data } = await supabase.auth.getUser()
    return data.user
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getCurrentSession() {
  try {
    const supabase = createClient()
    const { data } = await supabase.auth.getSession()
    return data.session
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

// Модифицируем функцию sendOTP для предотвращения дублирования запросов
export async function sendOTP(email: string, redirectUrl: string, requestId = "") {
  // Если requestId не предоставлен, это первый вызов с клиента
  const isFirstCall = !requestId

  // Генерируем requestId только для первого вызова
  if (isFirstCall) {
    requestId = generateRequestId()
  } else if (await isRequestProcessed(requestId)) {
    // Если запрос уже был обработан, возвращаем успешный результат
    console.log(`[Server Action] Request ${requestId} already processed, skipping duplicate`)
    return { success: true, requestId }
  }

  // Создаем уникальный ключ для этого запроса
  const requestKey = `${email}:${redirectUrl}`

  // Добавляем логирование для отладки
  console.log(`[Server Action] Sending OTP to ${email} with redirect to ${redirectUrl}, requestId: ${requestId}`)

  // Проверяем, не обрабатывали ли мы уже этот запрос недавно
  if (recentOTPRequests.has(requestKey)) {
    const cachedResult = recentOTPRequests.get(requestKey)
    const now = Date.now()

    // Если запрос был обработан менее 5 секунд назад, возвращаем кэшированный результат
    if (now - cachedResult!.timestamp < 5000) {
      console.log(`[Server Action] Returning cached OTP request result for ${email}`)
      return { ...cachedResult, requestId }
    }
  }

  try {
    // Создаем клиент Supabase только один раз для этого запроса
    const supabase = createClient()

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: redirectUrl,
        shouldCreateUser: true,
      },
    })

    if (error) {
      console.error("[Server Action] Error sending OTP:", error.message)
      const result = { success: false, error: error.message, timestamp: Date.now(), requestId }
      recentOTPRequests.set(requestKey, result)
      return result
    }

    console.log("[Server Action] OTP sent successfully")
    const result = { success: true, timestamp: Date.now(), requestId }
    recentOTPRequests.set(requestKey, result)

    // Маркируем запрос как обработанный
    await markRequestAsProcessed(requestId)


    // Очищаем кэш для этого запроса через некоторое время
    setTimeout(() => {
      recentOTPRequests.delete(requestKey)
    }, 10000)

    return result
  } catch (error: any) {
    console.error("[Server Action] Unexpected error sending OTP:", error)
    const result = {
      success: false,
      error: error.message || "Unexpected error occurred",
      timestamp: Date.now(),
      requestId,
    }
    recentOTPRequests.set(requestKey, result)
    return result
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

// Изменим функцию verifyOTP, чтобы она правильно обрабатывала дубликаты
export async function verifyOTP(email: string, token: string, requestId = "") {
  // Если requestId не предоставлен, это первый вызов с клиента
  const isFirstCall = !requestId

  // Генерируем requestId только для первого вызова
  if (isFirstCall) {
    requestId = generateRequestId()
  } else if (isRequestProcessed(requestId)) {
    // Если запрос уже был обработан, возвращаем успешный результат
    console.log(`[Server Action] Request ${requestId} already processed, skipping duplicate`)

    // Важное изменение: возвращаем успешный результат вместо пропуска запроса
    return { success: true, requestId }
  }

  // Создаем уникальный ключ для этой комбинации email+token
  const requestKey = `${email}:${token}`

  console.log(
    `[Server Action] Verifying OTP for ${email}, token: ${token.substring(0, 2)}****, requestId: ${requestId}`,
  )

  // Проверяем, не обрабатывали ли мы уже этот запрос недавно
  if (recentVerifications.has(requestKey)) {
    console.log("[Server Action] Returning cached verification result")
    return { ...recentVerifications.get(requestKey), requestId } as {
      success: boolean
      error?: string
      requestId: string
    }
  }

  try {
    // Создаем клиент Supabase только один раз для этого запроса
    const supabase = createClient()

    // Используем более надежный метод signInWithOtp вместо verifyOtp
    const { data, error } = await supabase.auth.signInWithOtp({
      email,
      token,
    })

    if (error) {
      console.error("[Server Action] Error verifying OTP:", error.message)
      const result = { success: false, error: error.message, timestamp: Date.now(), requestId }
      recentVerifications.set(requestKey, result)
      return result
    }

    if (!data.session) {
      console.error("[Server Action] Session not created after OTP verification")
      const result = { success: false, error: "Не удалось создать сессию", timestamp: Date.now(), requestId }
      recentVerifications.set(requestKey, result)
      return result
    }

    // Явно устанавливаем сессию в куки
    await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    })

    // Добавляем логирование для отладки
    console.log("[Server Action] Session successfully established:", !!data.session)

    const result = { success: true, timestamp: Date.now(), requestId }
    recentVerifications.set(requestKey, result)

    // Маркируем запрос как обработанный
    await markRequestAsProcessed(requestId)

    // Очищаем кэш для этого запроса через некоторое время
    setTimeout(() => {
      recentVerifications.delete(requestKey)
    }, 10000)

    return result
  } catch (error: any) {
    console.error("[Server Action] Unexpected error verifying OTP:", error)
    const result = {
      success: false,
      error: error.message || "Unexpected error occurred",
      timestamp: Date.now(),
      requestId,
    }
    recentVerifications.set(requestKey, result)
    return result
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function signOut() {
  try {
    const supabase = createClient()
    await supabase.auth.signOut()
    revalidatePath("/")
    return { success: true }
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

// Профиль компании
export async function getUserCompanyProfile(userId: string | undefined) {
  if (!userId) return null

  try {
    const supabase = createClient()
    const { data } = await supabase.from("company_profiles").select("id, name").eq("user_id", userId).single()
    return data
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getCompanyProfile(companyId: string) {
  try {
    const supabase = createClient()
    const { data } = await supabase.from("company_profiles").select("id, name, user_id").eq("id", companyId).single()
    return data
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function createCompanyProfile(profileData: any) {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.from("company_profiles").insert([profileData]).select()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, data }
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

// Чеклисты
export async function getChecklistUuids() {
  try {
    const supabase = createClient()
    const { data } = await supabase.from("checklists").select("number, uuid")
    return data || []
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getChecklistsWithQuestionCount() {
  try {
    const supabase = createClient()
    
    // Получаем список чеклистов
    const { data: checklistsData } = await supabase
      .from("checklists")
      .select("number, title")
      .order("number", { ascending: true })

    if (!checklistsData) return []

    // Получаем количество вопросов для каждого чеклиста
    const checklistsWithQuestionCount = await Promise.all(
      checklistsData.map(async (checklist) => {
        const { count } = await supabase
          .from("questions")
          .select("*", { count: "exact", head: true })
          .eq("checklist_number", checklist.number)
          .eq("is_parent", false)

        return {
          ...checklist,
          question_count: count || 0,
        }
      }),
    )

    return checklistsWithQuestionCount
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getChecklist(checklistNumber: string) {
  try {
    const supabase = createClient()
    const { data } = await supabase
      .from("checklists")
      .select("number, uuid, title")
      .eq("number", checklistNumber)
      .single()
    return data
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getQuestions(checklistNumber: string, checklistUuid: string) {
  try {
    const supabase = createClient()
    const { data } = await supabase
      .from("questions")
      .select("*")
      .eq("checklist_number", checklistNumber)
      .eq("checklist_uuid", checklistUuid)
      .order("question_number", { ascending: true })
    return data || []
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getTestResults(companyProfileId: string) {
  try {
    const supabase = createClient()
    const { data } = await supabase
      .from("test_results")
      .select("checklist_uuid, percentage, result_category, completed_at, is_completed")
      .eq("company_profile_id", companyProfileId)
      .order("completed_at", { ascending: false })

    return data || []
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getTestResult(companyId: string, checklistUuid: string) {
  try {
    const supabase = createClient()
    const { data } = await supabase
      .from("test_results")
      .select("*")
      .eq("company_profile_id", companyId)
      .eq("checklist_uuid", checklistUuid)
      .order("completed_at", { ascending: false })
      .limit(1)
      .single()
    return data
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getTotalQuestions(checklistNumber: number) {
  try {
    const supabase = createClient()
    const { count } = await supabase
      .from("questions")
      .select("*", { count: "exact", head: true })
      .eq("checklist_number", checklistNumber)
      .eq("is_parent", false)

    return count || 0
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getAnswers(companyProfileId: string, checklistUuid: string) {
  try {
    const supabase = createClient()
    const { data } = await supabase
      .from("answers")
      .select("*")
      .eq("company_profile_id", companyProfileId)
      .eq("checklist_uuid", checklistUuid)

    return data || []
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function deleteAnswers(companyProfileId: string, checklistUuid: string) {
  try {
    const supabase = createClient()
    const { error } = await supabase
      .from("answers")
      .delete()
      .eq("company_profile_id", companyProfileId)
      .eq("checklist_uuid", checklistUuid)

    if (error) {
      throw error
    }

    return { success: true }
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function saveAnswer({
  companyId,
  checklistUuid,
  questionId,
  isPositive,
}: {
  companyId: string
  checklistUuid: string
  questionId: string
  isPositive: boolean
}) {
  try {
    console.log("[Server] Сохранение ответа:", { companyId, checklistUuid, questionId, isPositive })
    const supabase = createClient()

    // Проверяем, существует ли уже ответ на этот вопрос
    const { data: existingAnswer } = await supabase
      .from("answers")
      .select("*")
      .eq("company_profile_id", companyId)
      .eq("checklist_uuid", checklistUuid)
      .eq("question_id", questionId)
      .single()

    if (existingAnswer) {
      // Обновляем существующий ответ
      const { error } = await supabase
        .from("answers")
        .update({ is_positive: isPositive })
        .eq("company_profile_id", companyId)
        .eq("checklist_uuid", checklistUuid)
        .eq("question_id", questionId)

      if (error) {
        console.error("[Server] Ошибка обновления ответа:", error.message)
        return { success: false, error: error.message }
      }
      console.log("[Server] Ответ успешно обновлен")
    } else {
      // Создаем новый ответ
      const { error } = await supabase.from("answers").insert([
        {
          company_profile_id: companyId,
          question_id: questionId,
          checklist_uuid: checklistUuid,
          is_positive: isPositive,
        },
      ])

      if (error) {
        console.error("[Server] Ошибка создания ответа:", error.message)
        return { success: false, error: error.message }
      }
      console.log("[Server] Новый ответ успешно создан")
    }

    console.log("[Server] Ответ сохранен успешно")
    return { success: true }
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function getAllResults(checklistUuid: string) {
  try {
    const supabase = createClient()
    const { data } = await supabase
      .from("test_results")
      .select("percentage")
      .eq("checklist_uuid", checklistUuid)
      .eq("is_completed", true)
      .order("percentage", { ascending: false })

    return data || []
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function resetTest(companyProfileId: string, checklistUuid: string) {
  try {
    const supabase = createClient()
    const { error } = await supabase
      .from("answers")
      .delete()
      .eq("company_profile_id", companyProfileId)
      .eq("checklist_uuid", checklistUuid)

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

export async function submitTestResults({
  companyId,
  checklistUuid,
  positiveAnswers,
  totalQuestions,
  percentage,
  resultCategory,
}: {
  companyId: string
  checklistUuid: string
  positiveAnswers: number
  totalQuestions: number
  percentage: number
  resultCategory: string
}) {
  try {
    const supabase = createClient()

    const { error } = await supabase.from("test_results").insert([
      {
        company_profile_id: companyId,
        checklist_uuid: checklistUuid,
        positive_answers: positiveAnswers,
        total_questions: totalQuestions,
        percentage,
        result_category: resultCategory,
        is_completed: true,
      },
    ])

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}

// DaData
export async function searchCompanies(query: string) {
  try {
    const dadataApiKey = process.env.DADATA_API_KEY

    if (!dadataApiKey) {
      throw new Error("DADATA_API_KEY не настроен")
    }

    const response = await fetch("https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/party", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Token ${dadataApiKey}`,
      },
      body: JSON.stringify({
        query,
        count: 10,
      }),
    })

    if (!response.ok) {
      throw new Error(`Ошибка API Dadata: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()
    return data
  } finally {
    // Сбрасываем клиент после завершения запроса
    resetRequestClient()
  }
}
