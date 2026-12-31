import Link from 'next/link'
import { HeroStagger, HeroStaggerItem } from '@/components/motion/HeroStagger'
import { serviceDetailTokens } from '@/components/service-detail/tokens'
import { HoverColorImages } from '@/components/ui/HoverColorPhoto'
import type { PhotoPair } from '@/lib/cms'
import { ShieldCheck } from 'lucide-react'

export type ServiceDetailHeroProps = {
  title: string
  description: string
  banner: PhotoPair
}

export function ServiceDetailHero({ title, description, banner }: ServiceDetailHeroProps) {
  return (
    <section
      className="hover-photo relative flex min-h-110 items-center overflow-hidden py-16 md:h-145 md:min-h-0 md:py-0"
      aria-labelledby="service-hero-title"
    >
      <HoverColorImages photo={banner} priority sizes="100vw" className="hero-ken-burns" />

      {/* Keeps the text readable on any photo; the right side stays clear on wide screens. */}
      <div className="absolute inset-0 bg-black/60 pointer-events-none md:bg-transparent md:bg-linear-to-r md:from-black/85 md:via-black/50 md:via-45% md:to-transparent md:to-75%" />

      <div className={`${serviceDetailTokens.container} relative z-10 w-full`}>
        <HeroStagger className="max-w-140">
          {/* Eyebrow badge */}
          <HeroStaggerItem>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-(--svc-primary)/30 bg-white/50 backdrop-blur-sm px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--svc-primary)]">
              <ShieldCheck className="h-3 w-3" />
              Specialized Service
            </span>
          </HeroStaggerItem>

          {/* Title */}
          <HeroStaggerItem>
            <h1
              id="service-hero-title"
              className="mt-5 text-[32px] leading-[1.05] font-black tracking-[-0.02em] text-[#f2d9a0] sm:text-[48px] lg:text-[56px] lg:leading-[1.0]"
            >
              {title}
            </h1>
          </HeroStaggerItem>

          {/* Description */}
          <HeroStaggerItem>
            <p className="mt-5 max-w-110 text-[14px] sm:text-[15px] font-medium text-white leading-[1.75]">
              {description}
            </p>
          </HeroStaggerItem>

          {/* CTA */}
          <HeroStaggerItem>
            <Link
              href="#consult-expert"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#f59e0b] hover:bg-[#d97706] px-7 h-12 text-[13px] font-extrabold text-white shadow-lg shadow-amber-500/30 transition-all duration-300 hover:scale-105 hover:shadow-amber-500/40"
            >
              Inquire Now<span aria-hidden>→</span>
            </Link>
          </HeroStaggerItem>
        </HeroStagger>
      </div>
    </section>
  )
}
