import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export function createClient() {
  const cookieStore = cookies()

  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Отсутствуют переменные окружения для Supabase. " +
        "Убедитесь, что SUPABASE_URL и SUPABASE_ANON_KEY установлены в вашей среде.",
    )
  }

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name) {
        return cookieStore.get(name)?.value
      },
      set(name, value, options) {
        cookieStore.set({ name, value, ...options })
      },
      remove(name, options) {
        cookieStore.set({ name, value: "", ...options })
      },
    },
  })
}

// Функция для сброса клиента (для совместимости)
export function resetRequestClient() {
  // Ничего не делаем, так как мы не кэшируем клиент
}

// Экспортируем функцию для получения текущего клиента без создания нового
export function getCurrentClient() {
  return null
}
