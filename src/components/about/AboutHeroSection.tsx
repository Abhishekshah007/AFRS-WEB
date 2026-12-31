import Link from 'next/link'
import { aboutTokens } from '@/components/about/tokens'
import { HoverColorPhoto } from '@/components/ui/HoverColorPhoto'
import type { PhotoPair } from '@/lib/cms'

export type AboutHeroSectionProps = {
  eyebrow?: string
  title: string
  subtitle: string
  ctaLabel?: string
  ctaHref?: string
  photo: PhotoPair
}

/**
 * Full-width blue hero with two-column layout (copy left, image right).
 */
export function AboutHeroSection({
  eyebrow = 'About AFRS',
  title,
  subtitle,
  ctaLabel = 'Download Programme',
  ctaHref = '#vision',
  photo,
}: Readonly<AboutHeroSectionProps>) {
  return (
    <section
      className="relative overflow-hidden text-white about-hero"
      aria-labelledby="about-hero-heading"
    >
      <div className={`${aboutTokens.container} relative z-10 py-16 md:py-20 lg:py-24`}>
        <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
          <div className="reveal-up max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">{eyebrow}</p>
            <h1
              id="about-hero-heading"
              className="mt-4 text-3xl sm:text-4xl lg:text-[44px] font-extrabold leading-[1.12] tracking-tight"
            >
              {title}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-white/85 text-justify sm:text-lg">
              {subtitle}
            </p>
            <Link href={ctaHref} className={`mt-8 ${aboutTokens.primaryBtn}`}>
              {ctaLabel}
            </Link>
          </div>

          <div className="relative reveal-up-d1">
            <div
              className={`mx-auto max-w-[480px] overflow-hidden ${aboutTokens.radiusImage} shadow-2xl ring-1 ring-white/20`}
            >
              <HoverColorPhoto photo={photo} priority sizes="(max-width: 540px) 100vw, 480px" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
