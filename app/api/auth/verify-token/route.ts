import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server-admin"

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json()

    if (!token) {
      return NextResponse.json({ success: false, error: "Token is required" }, { status: 400 })
    }

    console.log("[API] Проверка токена:", token)

    // Проверяем переменные окружения
    const supabaseUrl = process.env.SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("[API] Missing environment variables:", {
        SUPABASE_URL: !!supabaseUrl,
        SUPABASE_SERVICE_ROLE_KEY: !!supabaseServiceKey,
      })
      return NextResponse.json({ success: false, error: "Missing environment variables" }, { status: 500 })
    }

    // Создаем клиент с сервисным ключом для административных операций
    const supabase = createClient()

    // Проверяем соединение с Supabase
    try {
      const { data: connectionTest, error: connectionError } = await supabase
        .from("user_tokens")
        .select("count(*)")
        .limit(1)

      if (connectionError) {
        console.error("[API] Ошибка соединения с Supabase:", connectionError)
        return NextResponse.json(
          { success: false, error: `Connection error: ${connectionError.message}` },
          { status: 500 },
        )
      }

      console.log("[API] Соединение с Supabase установлено успешно")
    } catch (connectionTestError: any) {
      console.error("[API] Ошибка при проверке соединения:", connectionTestError)
      return NextResponse.json(
        { success: false, error: `Connection test error: ${connectionTestError.message}` },
        { status: 500 },
      )
    }

    // Проверяем, существует ли токен в нашей базе
    try {
      const { data: existingToken, error: tokenError } = await supabase
        .from("user_tokens")
        .select("user_id")
        .eq("external_token", token)
        .single()

      if (tokenError && tokenError.code !== "PGRST116") {
        // PGRST116 - это код ошибки "не найдено"
        console.error("[API] Ошибка при поиске токена:", tokenError)
        return NextResponse.json(
          { success: false, error: `Token search error: ${tokenError.message}` },
          { status: 500 },
        )
      }

      return NextResponse.json({
        success: true,
        tokenExists: !!existingToken,
        userId: existingToken?.user_id || null,
      })
    } catch (tokenSearchError: any) {
      console.error("[API] Ошибка при поиске токена:", tokenSearchError)
      return NextResponse.json(
        { success: false, error: `Token search error: ${tokenSearchError.message}` },
        { status: 500 },
      )
    }
  } catch (error: any) {
    console.error("[API] Ошибка проверки токена:", error)
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred" },
      { status: 500 },
    )
  }
}
