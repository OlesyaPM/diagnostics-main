import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json()

    if (!token) {
      return NextResponse.json({ success: false, error: "Token is required" }, { status: 400 })
    }

    console.log("[API] Создание пользователя для токена:", token)

    // Получаем значения из переменных окружения
    const supabaseUrl = process.env.SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const userFixedPassword = process.env.USER_FIXED_PASSWORD || "password123"

    if (!supabaseUrl) {
      return NextResponse.json({ success: false, error: "Missing SUPABASE_URL" }, { status: 500 })
    }

    if (!supabaseServiceKey) {
      return NextResponse.json({ success: false, error: "Missing SUPABASE_SERVICE_ROLE_KEY" }, { status: 500 })
    }

    console.log("[API] SUPABASE_URL:", supabaseUrl)
    console.log(
      "[API] SUPABASE_SERVICE_ROLE_KEY:",
      "Установлен (первые 10 символов: " + supabaseServiceKey.substring(0, 10) + "...)"
    )

    // Создаем клиент с использованием переменных окружения
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Генерируем email на основе токена
    const email = `user_${Date.now()}@example.com`

    console.log("[API] Создание пользователя с email:", email)

    // Создаем пользователя
    const { data: userData, error: userError } = await supabase.auth.admin.createUser({
      email,
      password: userFixedPassword,
      email_confirm: true,
    })

    if (userError) {
      console.error("[API] Ошибка создания пользователя:", userError)
      return NextResponse.json({ success: false, error: `User creation error: ${userError.message}` }, { status: 500 })
    }

    const userId = userData.user.id
    console.log("[API] Пользователь создан с ID:", userId)

    // Сохраняем связь между внешним токеном и пользователем
    const { error: tokenError } = await supabase.from("user_tokens").insert({ user_id: userId, external_token: token })

    if (tokenError) {
      console.error("[API] Ошибка сохранения токена:", tokenError)
      return NextResponse.json({ success: false, error: `Token save error: ${tokenError.message}` }, { status: 500 })
    }

    console.log("[API] Токен сохранен успешно")

    return NextResponse.json({
      success: true,
      userId,
      userEmail: email,
    })
  } catch (error: any) {
    console.error("[API] Ошибка создания пользователя:", error)
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred" },
      { status: 500 },
    )
  }
}
