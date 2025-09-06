import Image from "next/image"

interface ExpertCommentProps {
  text: string
  expertName?: string
  expertTitle?: string
}

export default function ExpertComment({
  text,
  expertName = "Сафонова Елена",
  expertTitle = "Эксперт ОТ",
}: ExpertCommentProps) {
  return (
    <div className="mt-6 bg-[rgba(247,198,39,0.1)] rounded-lg p-4 border border-brand-light">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <Image
            src="/images/expert-avatar.png"
            alt={expertName}
            width={40}
            height={40}
            className="rounded-full border-2 border-brand"
          />
        </div>
        <div>
          <p className="text-sm text-brand-darkgray mb-2">{text}</p>
          <div className="flex items-center gap-1">
            <p className="text-xs font-medium text-brand-darkgray">{expertName}</p>
            <span className="text-xs text-brand-gray">•</span>
            <p className="text-xs text-brand-gray">{expertTitle}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
