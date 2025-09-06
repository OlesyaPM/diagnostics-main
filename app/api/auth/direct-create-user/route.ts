import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server-admin"

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json()

    if (!token) {
      return NextResponse.json({ success: false, error: "Token is required" }, { status: 400 })
    }

    console.log("[API] Создание пользователя для токена:", token)

    // Получаем пароль из переменных окружения
    const userFixedPassword = process.env.USER_FIXED_PASSWORD
    
    if (!userFixedPassword) {
      console.error("[API] Отсутствует переменная окружения USER_FIXED_PASSWORD")
      return NextResponse.json(
        { success: false, error: "Missing USER_FIXED_PASSWORD environment variable" },
        { status: 500 }
      )
    }

    // Создаем клиент с сервисным ключом для административных операций
    const supabase = createClient()

    // Проверяем, существует ли токен в нашей базе
    const { data: existingToken, error: tokenError } = await supabase
      .from("user_tokens")
      .select("user_id")
      .eq("external_token", token)
      .single()

    if (existingToken) {
      // Если токен существует, получаем данные пользователя
      const userId = existingToken.user_id
      console.log("[API] Найден существующий пользователь:", userId)

      // Получаем email пользователя
      const { data: userData, error: userDataError } = await supabase.auth.admin.getUserById(userId)

      if (userDataError || !userData.user) {
        console.error("[API] Ошибка при получении данных пользователя:", userDataError)
        return NextResponse.json(
          {
            success: false,
            error: `Failed to get user data: ${userDataError?.message || "User not found"}`,
          },
          { status: 500 },
        )
      }

      const userEmail = userData.user.email || `user_${userId}@example.com`

      // Обновляем время последнего использования токена
      await supabase.from("user_tokens").update({ last_used_at: new Date().toISOString() }).eq("external_token", token)

      return NextResponse.json({
        success: true,
        userExists: true,
        userId,
        userEmail,
      })
    } else {
      // Если токен не существует, создаем нового пользователя
      console.log("[API] Создаем нового пользователя")

      // Генерируем уникальный email
      const uniqueId = Date.now().toString() + Math.random().toString(36).substring(2, 7)
      const userEmail = `user_${uniqueId}@example.com`

      console.log("[API] Создаем пользователя с email:", userEmail)

      // Используем admin API для создания пользователя
      const { data: newUser, error: userError } = await supabase.auth.admin.createUser({
        email: userEmail,
        password: userFixedPassword,
        email_confirm: true,
      })

      if (userError) {
        console.error("[API] Ошибка при создании пользователя:", userError)
        return NextResponse.json(
          { success: false, error: `Failed to create user: ${userError.message}` },
          { status: 500 },
        )
      }

      if (!newUser || !newUser.user) {
        console.error("[API] Пользователь не создан, но ошибки нет")
        return NextResponse.json(
          { success: false, error: "Failed to create user: No user data returned" },
          { status: 500 },
        )
      }

      const userId = newUser.user.id
      console.log("[API] Создан новый пользователь:", userId)

      // Сохраняем токен в базе данных
      const { error: insertError } = await supabase.from("user_tokens").insert({
        user_id: userId,
        external_token: token,
      })

      if (insertError) {
        console.error("[API] Ошибка при сохранении токена:", insertError)
        return NextResponse.json(
          { success: false, error: `Failed to save token: ${insertError.message}` },
          { status: 500 },
        )
      }

      return NextResponse.json({
        success: true,
        userExists: false,
        userId,
        userEmail,
      })
    }
  } catch (error: any) {
    console.error("[API] Ошибка создания пользователя:", error)
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred" },
      { status: 500 },
    )
  }
}
