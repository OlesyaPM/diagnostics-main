import { Badge } from "@/components/ui/badge"

interface RankingBadgeProps {
  percentile: number
}

export default function RankingBadge({ percentile }: RankingBadgeProps) {
  // Определяем цвет и текст в зависимости от процентиля
  let color = ""
  let text = ""

  if (percentile >= 90) {
    color = "bg-green-500 hover:bg-green-600"
    text = "Топ 10%"
  } else if (percentile >= 75) {
    color = "bg-green-400 hover:bg-green-500"
    text = "Топ 25%"
  } else if (percentile >= 50) {
    color = "bg-brand hover:bg-brand-light"
    text = "Выше среднего"
  } else if (percentile >= 25) {
    color = "bg-orange-400 hover:bg-orange-500"
    text = "Ниже среднего"
  } else {
    color = "bg-red-400 hover:bg-red-500"
    text = "Нижние 25%"
  }

  return <Badge className={`${color} text-brand-darkgray`}>{text}</Badge>
}
