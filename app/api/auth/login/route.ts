import { createClient } from "@/utils/supabase/server"
import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    // Получаем email из запроса
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { error: "Email не указан" },
        { status: 400 }
      )
    }

    // Получаем пароль из переменных окружения
    const userFixedPassword = process.env.USER_FIXED_PASSWORD

    if (!userFixedPassword) {
      console.error("[Server] Отсутствует переменная окружения USER_FIXED_PASSWORD")
      return NextResponse.json(
        { error: "Ошибка конфигурации сервера" },
        { status: 500 }
      )
    }

    // Создаем серверный клиент Supabase с поддержкой cookies
    const supabase = createClient()

    // Выполняем вход с помощью email и пароля
    console.log("[Server] Выполняем вход для пользователя:", email)
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: userFixedPassword,
    })

    if (error) {
      console.error("[Server] Ошибка при входе:", error.message)
      return NextResponse.json(
        { error: `Ошибка при входе: ${error.message}` },
        { status: 401 }
      )
    }

    if (!data.session) {
      console.error("[Server] Сессия не создана")
      return NextResponse.json(
        { error: "Сессия не создана" },
        { status: 500 }
      )
    }

    console.log("[Server] Вход выполнен успешно, сессия создана и сохранена в cookies")

    // Возвращаем успешный результат (сессия уже сохранена в cookies серверным клиентом)
    return NextResponse.json({
      success: true,
      session: {
        access_token: "Установлен в cookies",
        refresh_token: "Установлен в cookies", 
        expires_at: data.session.expires_at,
      },
      user: data.user,
    })
  } catch (err: any) {
    console.error("[Server] Ошибка при обработке запроса:", err)
    return NextResponse.json(
      { error: err.message || "Произошла ошибка при входе" },
      { status: 500 }
    )
  }
}