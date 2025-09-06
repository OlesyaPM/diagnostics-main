import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"
import { cookies } from "next/headers"

// Фиксированный пароль для всех пользователей
const FIXED_PASSWORD =
  process.env.USER_FIXED_PASSWORD || "diagnostics_secure_password_123"

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email is required" },
        { status: 400 },
      )
    }

    console.log("[API] Выполняем вход для пользователя:", email)

    // Создаем клиент Supabase
    const supabase = createClient()

    // Выполняем вход с помощью email и пароля
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: FIXED_PASSWORD,
    })

    if (error) {
      console.error("[API] Ошибка при входе:", error)
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 },
      )
    }

    if (!data.session) {
      console.error("[API] Сессия не создана")
      return NextResponse.json(
        { success: false, error: "Session not created" },
        { status: 500 },
      )
    }

    console.log("[API] Вход выполнен успешно, сессия создана")

    // ✅ Получаем стор куков
    const cookieStore = await cookies()
    const allCookies = cookieStore.getAll()
    const cookieNames = allCookies.map((c) => c.name)

    return NextResponse.json({
      success: true,
      message: "Вход выполнен успешно",
      cookies: cookieNames,
    })
  } catch (error: any) {
    console.error("[API] Ошибка при входе:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || "An unexpected error occurred",
      },
      { status: 500 },
    )
  }
}
