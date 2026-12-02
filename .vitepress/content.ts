import { createContentLoader } from 'vitepress'
import type { Article } from './site'

export function loadArticles(layout: 'note' | 'tutorial') {
  const pattern = layout === 'note' ? ['posts/**/*.md', 'notes/**/*.md'] : 'tutorial/**/*.md'
  return createContentLoader(pattern, {
    transform(pages): Article[] {
      return pages.filter(({ frontmatter }) => frontmatter.layout === layout && frontmatter.published === true)
        .map(({ url, frontmatter }) => {
          const { title, date, updated, description, category, tags, section, original_url: source } = frontmatter
          if (typeof title !== 'string' || !title || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
              !Number.isFinite(Date.parse(date)) || (updated && !Number.isFinite(Date.parse(updated))) || !Array.isArray(tags)) {
            throw new Error(`Invalid article metadata: ${url}`)
          }
          return { url, title, description: description || '', date, updated, category: category || '', tags, section, source }
        })
        .sort((first, second) => layout === 'note' ? second.date.localeCompare(first.date) || first.url.localeCompare(second.url) : first.url.localeCompare(second.url, 'en', { numeric: true }))
    },
  })
}
