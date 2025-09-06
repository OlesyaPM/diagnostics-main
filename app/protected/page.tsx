import ProtectedPage from "@/components/auth/protected-page"

export default function ProtectedContent() {
  return (
    <ProtectedPage>
      <div className="container mx-auto py-8 px-4">
        <h1 className="text-2xl font-bold mb-4">Защищенная страница</h1>
        <p>Эта страница доступна только авторизованным пользователям.</p>
      </div>
    </ProtectedPage>
  )
}
