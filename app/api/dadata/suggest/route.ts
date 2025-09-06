import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const { query } = await request.json()

    if (!query || query.length < 3) {
      return NextResponse.json({ suggestions: [] })
    }

    const dadataApiKey = process.env.DADATA_API_KEY

    if (!dadataApiKey) {
      throw new Error("DADATA_API_KEY не настроен")
    }

    const response = await fetch("https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/party", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Token ${dadataApiKey}`,
      },
      body: JSON.stringify({
        query,
        count: 10,
      }),
    })

    if (!response.ok) {
      throw new Error(`Ошибка API Dadata: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error: any) {
    console.error("Error in Dadata API:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
