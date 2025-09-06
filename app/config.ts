// Конфигурационные параметры приложения
export const config = {
  // URL внешнего сервиса авторизации
  authServiceUrl: process.env.AUTH_SERVICE_URL || "https://test.glav.pro/site/login",

  // Путь для обработки callback после авторизации
  authCallbackPath: "/auth/external-callback",

  // Получаем полный URL для callback
  get authCallbackUrl() {
    // Используем window.location.origin на клиенте и NEXT_PUBLIC_APP_URL на сервере
    const baseUrl = typeof window !== 'undefined' 
      ? window.location.origin 
      : (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000");
    
    return `${baseUrl}${this.authCallbackPath}`
  },
}

export default config
