import { createClient as createSupabaseClient } from "@supabase/supabase-js"

// Кэш для хранения клиента Supabase
let supabaseClient: ReturnType<typeof createSupabaseClient> | null = null

export function createClient() {
  // Создаем клиент только один раз
  if (supabaseClient) {
    return supabaseClient
  }

  // Получаем URL и SERVICE_ROLE_KEY из переменных окружения
  const supabaseUrl = process.env.SUPABASE_URL || ""
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""

  console.log("[Server Admin] SUPABASE_URL:", supabaseUrl ? "Установлен" : "Не установлен")
  console.log(
    "[Server Admin] SUPABASE_SERVICE_ROLE_KEY:",
    supabaseServiceKey ? `Установлен (первые 10 символов: ${supabaseServiceKey.substring(0, 10)}...)` : "Не установлен",
  )

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("[Server Admin] Отсутствуют переменные окружения SUPABASE_URL или SUPABASE_SERVICE_ROLE_KEY")
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables")
  }

  try {
    // Создаем клиент с сервисным ключом
    supabaseClient = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
    console.log("[Server Admin] Клиент Supabase Admin создан успешно")
  } catch (error) {
    console.error("[Server Admin] Ошибка при создании клиента Supabase Admin:", error)
    throw error
  }

  return supabaseClient
}
