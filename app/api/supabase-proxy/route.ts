import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/utils/supabase/server"

// Этот API-маршрут будет служить прокси для клиентских компонентов,
// которым нужно взаимодействовать с Supabase

export async function POST(request: NextRequest) {
  try {
    const { action, params } = await request.json()
    const supabase = createClient()

    let result

    // Обрабатываем различные действия
    switch (action) {
      case "getUser":
        result = await supabase.auth.getUser()
        break
      case "getData":
        // Пример получения данных из таблицы
        if (params?.table) {
          result = await supabase.from(params.table).select(params.select || "*")
        }
        break
      // Добавьте другие действия по мере необходимости
      default:
        return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 })
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error("Ошибка в Supabase прокси:", error)
    return NextResponse.json({ error: "Внутренняя ошибка сервера" }, { status: 500 })
  }
}
