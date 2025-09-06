import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Получаем ключ API из переменных окружения
    const supabaseUrl = process.env.SUPABASE_URL || ""
    const supabaseKey = process.env.SUPABASE_ANON_KEY || ""

    // Проверяем, что ключ API установлен
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        {
          success: false,
          error: "Отсутствуют переменные окружения SUPABASE_URL или SUPABASE_ANON_KEY",
        },
        { status: 500 },
      )
    }

    // Возвращаем информацию о ключе API
    return NextResponse.json({
      success: true,
      supabaseUrl,
      supabaseKey: supabaseKey.substring(0, 10) + "...",
    })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred" },
      { status: 500 },
    )
  }
}
