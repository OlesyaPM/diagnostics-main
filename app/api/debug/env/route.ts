import { type NextRequest, NextResponse } from "next/server"

export async function GET(_request: NextRequest) {
  return NextResponse.json({
    // Маскируем значения, чтобы не раскрывать секреты
    supabase: {
      url: process.env.SUPABASE_URL ? "Установлен" : "Не установлен",
      anon_key: process.env.SUPABASE_ANON_KEY
        ? `Установлен (первые 10 символов: ${process.env.SUPABASE_ANON_KEY.substring(0, 10)}...)`
        : "Не установлен",
      service_role_key: process.env.SUPABASE_SERVICE_ROLE_KEY
        ? `Установлен (первые 10 символов: ${process.env.SUPABASE_SERVICE_ROLE_KEY.substring(0, 10)}...)`
        : "Не установлен",
    },
    client: {
      next_public_supabase_url: process.env.NEXT_PUBLIC_SUPABASE_URL ? "Установлен" : "Не установлен",
      next_public_supabase_anon_key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ? `Установлен (первые 10 символов: ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.substring(0, 10)}...)`
        : "Не установлен",
      next_public_user_fixed_password: process.env.NEXT_PUBLIC_USER_FIXED_PASSWORD ? "Установлен" : "Не установлен",
    },
    other: {
      dadata_api_key: process.env.DADATA_API_KEY ? "Установлен" : "Не установлен",
      next_public_yandex_metrika_id: process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID ? "Установлен" : "Не установлен",
      user_fixed_password: process.env.USER_FIXED_PASSWORD ? "Установлен" : "Не установлен",
      auth_service_url: process.env.AUTH_SERVICE_URL ? "Установлен" : "Не установлен",
      next_public_app_url: process.env.NEXT_PUBLIC_APP_URL ? "Установлен" : "Не установлен",
    },
  })
}
