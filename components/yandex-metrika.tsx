"use client"

import { useEffect } from "react"
import Script from "next/script"

interface YandexMetrikaProps {
  metrikaId: string
}

export default function YandexMetrika({ metrikaId }: YandexMetrikaProps) {
  // Инициализация счетчика при монтировании компонента
  useEffect(() => {
    // Проверяем, что мы в браузере и метрика уже загружена
    if (typeof window !== "undefined" && window.ym) {
      window.ym(Number(metrikaId), "init", {
        clickmap: true,
        trackLinks: true,
        accurateTrackBounce: true,
      })

      // Получаем параметры из URL без использования useSearchParams
      const urlParams = new URLSearchParams(window.location.search)
      const okved = urlParams.get("okved")
      const inn = urlParams.get("inn")
      const login = urlParams.get("login")

      // Если есть хотя бы один параметр, передаем их в метрику
      if (okved || inn || login) {
        window.ym(Number(metrikaId), "userParams", {
          okved: okved,
          inn: inn,
          login: login,
        })

        // Для отладки
        console.log("Передаем параметры в Яндекс.Метрику:", { okved, inn, login })
      }
    }
  }, [metrikaId])

  return (
    <>
      <Script id="yandex-metrika" strategy="afterInteractive">
        {`
          (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
          m[i].l=1*new Date();
          for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
          k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
          (window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

          ym(${metrikaId}, "init", {
            clickmap: true,
            trackLinks: true,
            accurateTrackBounce: true
          });
        `}
      </Script>
      <noscript>
        <div>
          <img
            src={`https://mc.yandex.ru/watch/${metrikaId}`}
            style={{ position: "absolute", left: "-9999px" }}
            alt=""
          />
        </div>
      </noscript>
    </>
  )
}

// Добавляем типы для window
declare global {
  interface Window {
    ym: (id: number, action: string, params?: any) => void
  }
}
