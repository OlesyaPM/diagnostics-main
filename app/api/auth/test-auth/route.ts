import { NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"
import { createClient as createAdminClient } from "@/utils/supabase/server-admin"

// Фиксированный пароль для всех пользователей
const FIXED_PASSWORD = process.env.USER_FIXED_PASSWORD || "diagnostics_secure_password_123"

export async function POST(request: Request) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 })
    }

    console.log("[API] Тестирование авторизации для пользователя:", email)

    // Проверяем, существует ли пользователь
    const adminClient = createAdminClient()
    const { data: userData, error: userError } = await adminClient.auth.admin.listUsers({
      perPage: 1,
      page: 1,
      filter: {
        email: email,
      },
    })

    if (userError) {
      console.error("[API] Ошибка при проверке пользователя:", userError)
      return NextResponse.json({ success: false, error: userError.message }, { status: 500 })
    }

    console.log("[API] Результат проверки пользователя:", userData)

    let userId = null
    if (userData && userData.users && userData.users.length > 0) {
      userId = userData.users[0].id
      console.log("[API] Пользователь найден:", userId)
    } else {
      console.log("[API] Пользователь не найден, создаем нового")

      // Создаем нового пользователя
      const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
        email,
        password: FIXED_PASSWORD,
        email_confirm: true,
      })

      if (createError) {
        console.error("[API] Ошибка при создании пользователя:", createError)
        return NextResponse.json({ success: false, error: createError.message }, { status: 500 })
      }

      if (!newUser || !newUser.user) {
        console.error("[API] Пользователь не создан")
        return NextResponse.json({ success: false, error: "User not created" }, { status: 500 })
      }

      userId = newUser.user.id
      console.log("[API] Создан новый пользователь:", userId)
    }

    // Пробуем авторизоваться
    console.log("[API] Пробуем авторизоваться с помощью signInWithPassword")
    const supabase = createClient()
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: FIXED_PASSWORD,
    })

    if (signInError) {
      console.error("[API] Ошибка при авторизации:", signInError)
      return NextResponse.json({ success: false, error: signInError.message }, { status: 500 })
    }

    if (!signInData || !signInData.session) {
      console.error("[API] Сессия не создана")
      return NextResponse.json({ success: false, error: "Session not created" }, { status: 500 })
    }

    console.log("[API] Авторизация успешна")
    return NextResponse.json({
      success: true,
      message: "Авторизация успешна",
      userId,
      session: {
        access_token: signInData.session.access_token ? "Установлен" : "Не установлен",
        refresh_token: signInData.session.refresh_token ? "Установлен" : "Не установлен",
        expires_at: signInData.session.expires_at,
      },
    })
  } catch (error: any) {
    console.error("[API] Ошибка при тестировании авторизации:", error)
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred" },
      { status: 500 },
    )
  }
}
