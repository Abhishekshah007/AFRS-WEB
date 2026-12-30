import { SectionHeader } from '@/components/ui/SectionHeader'
import { AnimateOnScroll } from '@/components/ui/AnimateOnScroll'
import { getAchievementStats } from '@/lib/queries/achievements'

const CARD_BACKGROUNDS = [
  'bg-[#4F86E8]',
  'bg-[#EF4444]',
  'bg-[#F97316]',
  'bg-[#10B981]',
  'bg-[#C9924A]',
] as const

const TONE_BACKGROUNDS: Record<string, string> = {
  blue: 'bg-[#4F86E8]',
  indigo: 'bg-[#4F86E8]',
  red: 'bg-[#EF4444]',
  purple: 'bg-[#EF4444]',
  orange: 'bg-[#F97316]',
  emerald: 'bg-[#10B981]',
  green: 'bg-[#10B981]',
}

function cardBackground(tone: string | null | undefined, index: number): string {
  if (tone && TONE_BACKGROUNDS[tone]) return TONE_BACKGROUNDS[tone]
  return CARD_BACKGROUNDS[index % CARD_BACKGROUNDS.length]
}

/** "Our Achievements" — the same section, with the same numbers, on the home and About pages. */
export async function OurAchievementsSection() {
  const items = await getAchievementStats()

  return (
    <section
      className="section-glow-top bg-[var(--brand-surface)] py-16 sm:py-20"
      aria-labelledby="our-achievements-heading"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-16">
        <SectionHeader
          id="our-achievements-heading"
          title="Our Achievements"
          subtitleClassName="text-center"
          subtitle="Making a difference in forensic science education"
        />

        {/* AnimateOnScroll wraps every child, so the widths are set on the direct children. */}
        <AnimateOnScroll
          stagger
          className="mt-10 flex flex-wrap justify-center gap-4 *:basis-[calc(50%-0.5rem)] lg:*:basis-[calc((100%-4rem)/5)]"
        >
          {items.map((item, index) => (
            <div
              key={`${item.label}-${index}`}
              className={`${cardBackground(item.tone, index)} card-pop card-pop-on-dark flex h-[110px] flex-col items-center justify-center rounded-2xl px-2 text-center shadow-[0_8px_20px_rgba(15,23,42,0.08)]`}
            >
              <p className="text-3xl font-extrabold leading-none text-white sm:text-4xl">
                {item.value}
              </p>
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-white/95 sm:text-xs">
                {item.label}
              </p>
            </div>
          ))}
        </AnimateOnScroll>
      </div>
    </section>
  )
}
