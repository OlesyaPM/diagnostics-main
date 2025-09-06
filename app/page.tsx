import { createClient } from "@/utils/supabase/server"
import Image from "next/image"
import Link from "next/link"
import ChecklistList from "@/components/checklist-list"

export default async function Home() {
  const supabase = createClient()

  // Получаем список чеклистов
  const { data: checklists, error } = await supabase
    .from("checklists")
    .select("number, title")
    .order("number", { ascending: true })

  if (error) {
    console.error("Error fetching checklists:", error)
  }

  // Получаем количество вопросов для каждого чеклиста, исключая родительские вопросы
  const checklistsWithQuestionCount = await Promise.all(
    (checklists || []).map(async (checklist) => {
      const { count } = await supabase
        .from("questions")
        .select("*", { count: "exact", head: true })
        .eq("checklist_number", checklist.number)
        .eq("is_parent", false) // Исключаем родительские вопросы из подсчета

      return {
        ...checklist,
        question_count: count || 0,
      }
    }),
  )

  // Проверяем, авторизован ли пользователь
  const {
    data: { session },
  } = await supabase.auth.getSession()
  const isAuthenticated = !!session

  return (
    <main className="flex min-h-screen flex-col items-center bg-gray-50">
      {/* Героическая секция */}
      <section className="w-full bg-gradient-to-b from-amber-50 to-white py-16 md:py-24">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12 items-center">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-brand-darkgray mb-4">
                Диагностика охраны труда
              </h1>
              <p className="text-xl text-brand-gray mb-6">
                Оцените соответствие вашей организации требованиям охраны труда и получите конкретные рекомендации по
                улучшению с помощью нашей системы диагностики.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-brand text-brand-darkgray font-medium hover:bg-brand-light transition-colors"
                >
                  {isAuthenticated ? "Перейти к чеклистам" : "Начать диагностику"}
                </Link>
                <Link
                  href="#how-it-works"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-md border border-gray-300 bg-white text-brand-darkgray font-medium hover:bg-gray-50 transition-colors"
                >
                  Как это работает
                </Link>
              </div>
            </div>
            <div className="flex justify-center">
              <Image
                src="/images/landing/hero.png"
                alt="Охрана труда"
                width={600}
                height={300}
                className="rounded-lg shadow-lg"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* Секция преимуществ */}
      <section id="benefits" className="w-full py-16 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-brand-darkgray mb-4">Преимущества нашей системы диагностики</h2>
            <p className="text-xl text-brand-gray max-w-3xl mx-auto">
              Мы разработали инструмент, который поможет вам оценить и улучшить систему охраны труда в вашей
              организации.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="bg-gray-50 p-6 rounded-lg border border-gray-100">
              <div className="w-12 h-12 bg-[rgba(247,198,39,0.2)] rounded-full flex items-center justify-center mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-brand"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Комплексная оценка</h3>
              <p className="text-brand-gray">
                Наши тесты охватывают все ключевые аспекты охраны труда, от специальной оценки условий труда до обучения
                сотрудников.
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg border border-gray-100">
              <div className="w-12 h-12 bg-[rgba(247,198,39,0.2)] rounded-full flex items-center justify-center mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-brand"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Сохранение прогресса</h3>
              <p className="text-brand-gray">
                Начните диагностику в любое время и продолжите позже — ваш прогресс автоматически сохраняется после
                каждого ответа.
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg border border-gray-100">
              <div className="w-12 h-12 bg-[rgba(247,198,39,0.2)] rounded-full flex items-center justify-center mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-brand"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Сравнительный анализ</h3>
              <p className="text-brand-gray">
                Узнайте, как ваша организация выглядит на фоне других компаний в вопросах охраны труда.
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg border border-gray-100">
              <div className="w-12 h-12 bg-[rgba(247,198,39,0.2)] rounded-full flex items-center justify-center mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-brand"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Конкретные рекомендации</h3>
              <p className="text-brand-gray">
                Получите практические советы и рекомендации, которые помогут улучшить систему охраны труда в вашей
                организации.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Как это работает */}
      <section id="how-it-works" className="w-full py-16 bg-gray-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-brand-darkgray mb-4">Как это работает</h2>
            <p className="text-xl text-brand-gray max-w-3xl mx-auto">
              Всего три простых шага отделяют вас от понимания текущего состояния охраны труда в вашей организации и
              получения рекомендаций по её улучшению.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-[rgba(247,198,39,0.2)] rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-brand">1</span>
              </div>
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Прохождение тестов</h3>
              <p className="text-brand-gray">
                Выберите интересующие вас тесты по охране труда и ответьте на вопросы. Вы можете прервать тест в любой
                момент и продолжить позже.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-[rgba(247,198,39,0.2)] rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-brand">2</span>
              </div>
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Получение результатов</h3>
              <p className="text-brand-gray">
                После завершения теста вы получите подробный отчет о текущем состоянии охраны труда в вашей организации.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-[rgba(247,198,39,0.2)] rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-brand">3</span>
              </div>
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Внедрение рекомендаций</h3>
              <p className="text-brand-gray">
                Используйте полученные рекомендации для улучшения системы охраны труда и проходите тесты повторно, чтобы
                отслеживать прогресс.
              </p>
            </div>
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-brand text-brand-darkgray font-medium hover:bg-brand-light transition-colors"
            >
              {isAuthenticated ? "Перейти к чеклистам" : "Начать диагностику"}
            </Link>
          </div>
        </div>
      </section>

      {/* Доступные чеклисты */}
      <section id="checklists" className="w-full py-16 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-brand-darkgray mb-4">Доступные тесты по охране труда</h2>
            <p className="text-xl text-brand-gray max-w-3xl mx-auto">
              Выберите интересующий вас тест и начните диагностику системы охраны труда в вашей организации.
            </p>
          </div>
          <div className="w-full mx-auto">
            <ChecklistList
              checklists={checklistsWithQuestionCount}
              showCreateProfileMessage={false}
              publicMode={true}
            />
          </div>
        </div>
      </section>

      {/* Часто задаваемые вопросы */}
      <section id="faq" className="w-full py-16 bg-gray-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-brand-darkgray mb-4">Часто задаваемые вопросы</h2>
            <p className="text-xl text-brand-gray max-w-3xl mx-auto">
              Ответы на наиболее распространенные вопросы о нашей системе диагностики охраны труда.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-4">
            <div className="bg-white rounded-lg p-6 border border-gray-100">
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Для кого предназначен этот сервис?</h3>
              <p className="text-brand-gray">
                Наш сервис предназначен для специалистов по охране труда, руководителей и HR-специалистов, которые хотят
                оценить соответствие своей организации требованиям охраны труда и найти пути для улучшения.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 border border-gray-100">
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Как сохраняется прогресс?</h3>
              <p className="text-brand-gray">
                Ваш прогресс сохраняется автоматически после каждого ответа. Вы можете прервать тест в любой момент и
                продолжить его позже с того места, где остановились.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 border border-gray-100">
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Как получить рекомендации?</h3>
              <p className="text-brand-gray">
                После завершения теста вы получите подробный отчет с результатами и конкретными рекомендациями по
                улучшению системы охраны труда. Рекомендации основаны на ваших ответах и требованиях законодательства.
              </p>
            </div>

            <div className="bg-white rounded-lg p-6 border border-gray-100">
              <h3 className="text-xl font-semibold text-brand-darkgray mb-2">Конфиденциальны ли мои данные?</h3>
              <p className="text-brand-gray">
                Да, все данные, которые вы предоставляете, строго конфиденциальны. Мы не передаем их третьим лицам и
                используем только для формирования рекомендаций и статистического анализа.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Упрощенный футер */}
      <footer className="w-full py-6 bg-brand-darkgray text-white">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <p className="text-gray-400">© 2025 Система диагностики охраны труда</p>
        </div>
      </footer>
    </main>
  )
}
