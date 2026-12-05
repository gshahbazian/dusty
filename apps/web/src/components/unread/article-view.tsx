import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import type { Article } from '@dusty/db'

import { exactTime } from '#/lib/time'
import { articleQuery } from '#/lib/queries'
import { prepareArticleHtml } from '#/components/unread/article-html'

export function ArticleView({ articleId }: { articleId: number }) {
  const query = useQuery(articleQuery(articleId))

  return (
    <article
      aria-label="Article"
      className="p-4 pb-28 lg:py-[clamp(1rem,7dvh,6rem)]"
    >
      <div className="mx-auto max-w-2xl">
        {query.isError && (
          <p className="text-destructive">
            Couldn't load the article. Please try again.
          </p>
        )}
        {query.data === null && (
          <p className="text-muted-foreground">
            This article is no longer here.
          </p>
        )}
        {query.data && <ArticleBody article={query.data} />}
      </div>
    </article>
  )
}

function ArticleBody({ article }: { article: Article }) {
  return (
    <>
      <header className="mb-7">
        <p className="text-muted-foreground text-sm">
          {article.siteUrl === null && article.feedTitle}
          {article.siteUrl !== null && (
            <a
              href={article.siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground underline-offset-4 hover:underline"
            >
              {article.feedTitle}
            </a>
          )}
        </p>
        <h2 className="text-2xl leading-tight font-semibold break-words">
          {article.url === null && (article.title ?? 'Untitled')}
          {article.url !== null && (
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="decoration-muted-foreground/40 hover:decoration-foreground underline-offset-4 hover:underline"
            >
              {article.title ?? 'Untitled'}
            </a>
          )}
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {article.author !== null && `${article.author} · `}
          <time dateTime={new Date(article.publishedAt).toISOString()}>
            {exactTime(article.publishedAt)}
          </time>
        </p>
      </header>
      {article.html !== null && <ArticleHtml html={article.html} />}
      {article.html === null && (
        <p className="text-muted-foreground">
          {article.excerpt ?? 'This article has no content in its feed.'}{' '}
          {article.url !== null && 'Open the title’s link to read it.'}
        </p>
      )}
    </>
  )
}

function ArticleHtml({ html }: { html: string }) {
  const prepared = useMemo(() => prepareArticleHtml(html), [html])

  return (
    <div
      className="typeset typeset-article"
      // oxlint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: prepared }}
    />
  )
}
