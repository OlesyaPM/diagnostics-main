import { NextResponse } from "next/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    // Получаем ключи API из переменных окружения
    const supabaseUrl = process.env.SUPABASE_URL || ""
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || ""
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""

    // Проверяем, что ключи API установлены
    if (!supabaseUrl) {
      return NextResponse.json(
        {
          success: false,
          error: "Отсутствует переменная окружения SUPABASE_URL",
        },
        { status: 500 },
      )
    }

    // Проверяем ключи API
    const anonKeyStatus = supabaseAnonKey ? "Установлен" : "Не установлен"
    const serviceRoleKeyStatus = supabaseServiceRoleKey ? "Установлен" : "Не установлен"

    // Проверяем, что ключи API работают
    let anonKeyWorks = false
    let serviceRoleKeyWorks = false

    if (supabaseAnonKey) {
      try {
        const supabaseAnon = createSupabaseClient(supabaseUrl, supabaseAnonKey)
        const { data: anonData, error: anonError } = await supabaseAnon.auth.getSession()
        anonKeyWorks = !anonError
      } catch (error) {
        console.error("Ошибка при проверке ANON_KEY:", error)
      }
    }

    if (supabaseServiceRoleKey) {
      try {
        const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceRoleKey, {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        })
        const { data: adminData, error: adminError } = await supabaseAdmin.auth.getSession()
        serviceRoleKeyWorks = !adminError
      } catch (error) {
        console.error("Ошибка при проверке SERVICE_ROLE_KEY:", error)
      }
    }

    // Возвращаем информацию о ключах API
    return NextResponse.json({
      success: true,
      supabaseUrl,
      anonKey: {
        status: anonKeyStatus,
        works: anonKeyWorks,
        prefix: supabaseAnonKey ? supabaseAnonKey.substring(0, 10) + "..." : null,
      },
      serviceRoleKey: {
        status: serviceRoleKeyStatus,
        works: serviceRoleKeyWorks,
        prefix: supabaseServiceRoleKey ? supabaseServiceRoleKey.substring(0, 10) + "..." : null,
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred" },
      { status: 500 },
    )
  }
}
