import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export function createClient(request: NextRequest) {
  // Создаем клиент Supabase с использованием cookies из запроса
  const supabase = createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: { path: string; maxAge: number; domain?: string }) {
          // Этот метод не используется в middleware, так как мы не устанавливаем cookies
        },
        remove(name: string, options: { path: string; domain?: string }) {
          // Этот метод не используется в middleware, так как мы не удаляем cookies
        },
      },
    },
  )

  return { supabase, response: NextResponse.next() }
}
