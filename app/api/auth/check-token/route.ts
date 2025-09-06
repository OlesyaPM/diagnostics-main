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

    // Проверяем, существует ли токен в базе данных
    const { data, error } = await supabase.from("user_tokens").select("user_id").eq("external_token", token).single()

    if (error && error.code !== "PGRST116") {
      console.error("Ошибка при проверке токена:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    if (!data) {
      // Токен не найден, но это не ошибка
      return NextResponse.json({
        success: true,
        userExists: false,
      })
    }

    // Токен найден, получаем данные пользователя
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(data.user_id)

    if (userError) {
      console.error("Ошибка при получении данных пользователя:", userError)
      return NextResponse.json({ success: false, error: userError.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      userExists: true,
      userId: data.user_id,
      email: userData.user.email,
      password: FIXED_PASSWORD,
    })
  } catch (error: any) {
    console.error("Ошибка при проверке токена:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
