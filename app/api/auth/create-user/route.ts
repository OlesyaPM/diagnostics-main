import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

// Фиксированный пароль для всех пользователей
const FIXED_PASSWORD = process.env.USER_FIXED_PASSWORD || "diagnostics_secure_password_123"

export async function POST(request: Request) {
  try {
    const { token } = await request.json()

    if (!token) {
      return NextResponse.json({ success: false, error: "Токен не указан" }, { status: 400 })
    }

    const supabase = createClient()

    // Генерируем уникальный email
    const uniqueId = Date.now().toString() + Math.random().toString(36).substring(2, 7)
    const email = `user_${uniqueId}@example.com`

    // Создаем пользователя
    const { data: userData, error: userError } = await supabase.auth.admin.createUser({
      email,
      password: FIXED_PASSWORD,
      email_confirm: true,
    })

    if (userError) {
      console.error("Ошибка при создании пользователя:", userError)
      return NextResponse.json({ success: false, error: userError.message }, { status: 500 })
    }

    // Сохраняем связь между токеном и пользователем
    const { error: tokenError } = await supabase.from("user_tokens").insert({
      user_id: userData.user.id,
      external_token: token,
    })

    if (tokenError) {
      console.error("Ошибка при сохранении токена:", tokenError)
      return NextResponse.json({ success: false, error: tokenError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      userId: userData.user.id,
      email,
      password: FIXED_PASSWORD,
    })
  } catch (error: any) {
    console.error("Ошибка при создании пользователя:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
