import Link from 'next/link'
import { ARTICLE_COVER_ASPECT, isGeneratedArticleImage } from '@/lib/seo/metadata'
import Image from 'next/image'
import type { ArticleListItem } from '@/components/student-hub/articles/types'
import { getCategoryTagClass } from '@/components/student-hub/articles/categoryStyles'
import { getArticleHref } from '@/components/student-hub/articles/links'
import { studentHubTokens } from '@/components/student-hub/tokens'

export type ArticleCardProps = {
  article: ArticleListItem
}

/**
 * Publication card for the recent articles grid.
 */
export function ArticleCard({ article }: ArticleCardProps) {
  const tagClass = getCategoryTagClass(article.category)
  const generated = isGeneratedArticleImage(article.coverUrl)

  return (
    <article className={`${studentHubTokens.radiusCard} border border-slate-100 bg-white overflow-hidden shadow-sm card-pop h-full flex flex-col`}>
      {/* Same shape as the generated share image (1200×630), so it is never cropped on any screen. */}
      <div className={`relative ${ARTICLE_COVER_ASPECT} bg-gradient-to-br from-slate-100 to-slate-200`}>
        {article.coverUrl ? (
          <Image src={article.coverUrl} unoptimized={generated} alt="" fill sizes="(max-width: 768px) 100vw, 25vw" className="object-cover" loading="lazy" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-4xl opacity-30" aria-hidden>
            📄
          </div>
        )}
        {/* The generated image already shows the category; don't cover its logo with a second one. */}
        {!generated && (
          <span className={`absolute top-3 left-3 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${tagClass}`}>
            {article.categoryLabel}
          </span>
        )}
      </div>
      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-extrabold text-slate-900 text-sm leading-snug line-clamp-2">
          <Link href={getArticleHref(article.slug)} className="hover:text-[var(--articles-primary)] transition">
            {article.title}
          </Link>
        </h3>
        <p className={`mt-2 text-xs flex-1 line-clamp-2 ${studentHubTokens.body}`}>{article.excerpt}</p>
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>By {article.authorName}</span>
          <span className="flex items-center gap-1">
            <span aria-hidden>🕒</span>
            {article.readTimeMinutes} min
          </span>
        </div>
      </div>
    </article>
  )
}
