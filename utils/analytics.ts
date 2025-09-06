"use client"

// Функция для отправки события просмотра страницы в Яндекс.Метрику
export const trackPageView = (url: string) => {
  if (typeof window !== "undefined" && window.ym) {
    const metrikaId = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID || "101378550"
    window.ym(Number(metrikaId), "hit", url)
  }
}

// Функция для отправки произвольного события в Яндекс.Метрику
export const trackEvent = (category: string, action: string, label?: string, value?: number) => {
  if (typeof window !== "undefined" && window.ym) {
    const metrikaId = process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID || "101378550"
    window.ym(Number(metrikaId), "reachGoal", action, { category, label, value })
  }
}
