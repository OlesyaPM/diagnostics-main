export default function Loading() {
  return (
    <div className="container mx-auto py-8 px-4 text-center">
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <div className="h-12 w-12 rounded-full border-4 border-brand border-t-transparent animate-spin"></div>
        <p className="mt-4 text-brand-gray">Загрузка чеклистов...</p>
      </div>
    </div>
  )
}
