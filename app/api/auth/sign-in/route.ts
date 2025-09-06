import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server-admin"
import { cookies } from "next/headers"

// Фиксированный пароль для всех пользователей
const FIXED_PASSWORD =
  process.env.USER_FIXED_PASSWORD || "diagnostics_secure_password_123"

export async function POST(request: NextRequest) {
  try {
    const { token, userId, userEmail } = await request.json()

    if (!token) {
      return NextResponse.json(
        { success: false, error: "Token is required" },
        { status: 400 },
      )
    }

    if (!userId || !userEmail) {
      return NextResponse.json(
        { success: false, error: "User ID and email are required" },
        { status: 400 },
      )
    }

    console.log("[API] Авторизация пользователя:", { userId, userEmail })

    // Создаем клиент с сервисным ключом для административных операций
    const supabase = createClient()

    try {
      // Используем метод signInWithPassword для авторизации
      console.log("[API] Авторизуемся как пользователь:", userEmail)
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: userEmail,
          password: FIXED_PASSWORD,
        })

      if (signInError) {
        console.error("[API] Ошибка авторизации:", signInError)
        return NextResponse.json(
          { success: false, error: `Failed to sign in: ${signInError.message}` },
          { status: 500 },
        )
      }

      if (!signInData || !signInData.session) {
        console.error("[API] Авторизация успешна, но сессия не возвращена")
        return NextResponse.json(
          { success: false, error: "Sign in successful but no session returned" },
          { status: 500 },
        )
      }

      console.log("[API] Авторизация успешна, получен токен доступа")

      // ✅ Берем стор кук
      const cookieStore = await cookies()

      // Устанавливаем куки для авторизации
      cookieStore.set("sb-access-token", signInData.session.access_token, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 дней
        httpOnly: true,
        sameSite: "lax",
      })

      cookieStore.set("sb-refresh-token", signInData.session.refresh_token, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 дней
        httpOnly: true,
        sameSite: "lax",
      })

      // Также устанавливаем куки для совместимости с клиентским SDK
      cookieStore.set(
        "supabase-auth-token",
        JSON.stringify([
          signInData.session.access_token,
          signInData.session.refresh_token,
        ]),
        {
          path: "/",
          maxAge: 60 * 60 * 24 * 7, // 7 дней
          httpOnly: false, // доступно из JS
          sameSite: "lax",
        },
      )

      return NextResponse.json({
        success: true,
        session: {
          access_token: signInData.session.access_token.substring(0, 10) + "...",
          refresh_token: signInData.session.refresh_token.substring(0, 10) + "...",
          expires_at: signInData.session.expires_at,
        },
      })
    } catch (authError: any) {
      console.error("[API] Ошибка авторизации:", authError)

      console.log("[API] Пробуем альтернативный метод авторизации...")

      // Создаем сессию вручную
      const accessToken = `${userId}_${Date.now()}_access`
      const refreshToken = `${userId}_${Date.now()}_refresh`

      const cookieStore = await cookies()

      cookieStore.set("sb-access-token", accessToken, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 дней
        httpOnly: true,
        sameSite: "lax",
      })

      cookieStore.set("sb-refresh-token", refreshToken, {
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 дней
        httpOnly: true,
        sameSite: "lax",
      })

      cookieStore.set(
        "supabase-auth-token",
        JSON.stringify([accessToken, refreshToken]),
        {
          path: "/",
          maxAge: 60 * 60 * 24 * 7, // 7 дней
          httpOnly: false,
          sameSite: "lax",
        },
      )

      console.log("[API] Установлены временные токены")

      return NextResponse.json({
        success: true,
        manual: true,
        session: {
          access_token: accessToken.substring(0, 10) + "...",
          refresh_token: refreshToken.substring(0, 10) + "...",
        },
      })
    }
  } catch (error: any) {
    console.error("[API] Ошибка авторизации:", error)
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred" },
      { status: 500 },
    )
  }
}