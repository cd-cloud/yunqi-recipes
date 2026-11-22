import { useState } from 'react'
import { UtensilsCrossed } from 'lucide-react'

interface RecipeImageProps {
  src?: string
  alt: string
  className?: string
}

export function RecipeImage({ src, alt, className = '' }: RecipeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string>()

  if (!src || failedSrc === src) {
    return (
      <div className={`recipe-image-fallback ${className}`} role="img" aria-label={`${alt}，暂无图片`}>
        <UtensilsCrossed aria-hidden="true" />
        <span>一道好菜，值得留下</span>
      </div>
    )
  }

  return (
    <img
      className={className}
      src={src}
      alt={alt}
      width="1200"
      height="800"
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  )
}
