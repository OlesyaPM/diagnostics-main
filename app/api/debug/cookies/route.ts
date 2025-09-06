import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export async function GET() {
  // ✅ cookies() теперь асинхронная
  const cookieStore = await cookies()
  const allCookies = cookieStore.getAll()

  // Проверяем наличие cookies авторизации
  const authCookies = {
    "sb-access-token": !!cookieStore.get("sb-access-token"),
    "sb-refresh-token": !!cookieStore.get("sb-refresh-token"),
    "supabase-auth-token": !!cookieStore.get("supabase-auth-token"),
  }

  return NextResponse.json({
    cookies: allCookies,
    count: allCookies.length,
    authCookies,
  })
}
