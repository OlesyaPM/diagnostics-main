import type React from "react"
import type { Metadata } from "next"
import { Roboto } from "next/font/google"
import "./globals.css"
import YandexMetrika from "@/components/yandex-metrika"
import { Header } from "@/components/header"

const roboto = Roboto({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-roboto",
})

export const metadata: Metadata = {
  title: "Диагностика охраны труда",
  description: "Сервис для диагностики и улучшения системы охраны труда в вашей организации",
    generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Получаем ID счетчика из переменных окружения
  const yandexMetrikaId = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID || "101378550"

  return (
    <html lang="ru" className={`scroll-smooth ${roboto.variable}`}>
      <body className={`${roboto.className} bg-gray-50 text-brand-darkgray`}>
        {/* Добавляем счетчик Яндекс.Метрики */}
        <YandexMetrika metrikaId={yandexMetrikaId} />

        <Header />

        <div className="container mx-auto">{children}</div>
      </body>
    </html>
  )
}
