import { Star } from 'lucide-react'

interface CheckinStarsProps {
  rating?: number
}

export function CheckinStars({ rating }: CheckinStarsProps) {
  if (!rating) return null
  return (
    <span className="checkin-stars" aria-label={`评价 ${rating} 星`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={index < rating ? 'is-filled' : 'is-empty'}
          fill={index < rating ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  )
}
