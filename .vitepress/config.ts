import { writeFile } from 'node:fs/promises'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { slug } from 'github-slugger'
import { defineConfig } from 'vitepress'
import { loadArticles } from './content'
import { origin, siteDescription, siteName } from './site'

const modified = new Map<string, string>()
const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const preferences = `try {
  const theme = localStorage.getItem('theme');
  document.documentElement.classList.toggle('dark', theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches));
  const font = localStorage.getItem('article-font');
  document.documentElement.dataset.articleFont = ['sans', 'serif', 'kai'].includes(font) ? font : 'sans';
} catch {}`

const drafts = ['posts', 'notes', 'tutorial'].flatMap(directory => readdirSync(directory, { recursive: true, encoding: 'utf8' })
  .filter(file => file.endsWith('.md'))
  .map(file => `${directory}/${file}`)
  .filter(file => /^published:[ \t]*false[ \t]*(?:#.*)?$/m.test(readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)^---[ \t]*$/m)?.[1] || '')))

export default defineConfig({
  lang: 'zh-CN',
  title: siteName,
  description: siteDescription,
  outDir: 'out',
  cleanUrls: true,
  appearance: false,
  srcExclude: ['README.md', 'AGENTS.md', 'CLAUDE.md', 'docs/**', 'drafts/**', 'workers/**', ...drafts],
  markdown: {
    anchor: { slugify: slug, uniqueSlugStartIndex: 1 },
    headers: { level: [2, 3] },
    toc: { level: [2, 3] },
    codeCopyButtonTitle: '复制代码',
    image: { lazyLoading: true },
    config(markdown) {
      markdown.renderer.rules.table_open = (tokens, index, options, _env, renderer) =>
        '<div class="table-scroll" tabindex="0" role="group" aria-label="表格">\n' +
        renderer.renderToken(tokens, index, options)
      markdown.renderer.rules.table_close = (tokens, index, options, _env, renderer) =>
        renderer.renderToken(tokens, index, options) + '</div>\n'
    },
  },
  head: [
    ['link', { rel: 'icon', href: '/favicon.ico' }],
    ['link', { rel: 'alternate', type: 'application/rss+xml', title: siteName, href: '/feed.xml' }],
    ['script', {}, preferences],
  ],
  transformPageData(page) {
    const path = '/' + page.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    const { frontmatter } = page
    const date = frontmatter.updated || frontmatter.date
    if (date && Number.isFinite(Date.parse(date))) modified.set(path, date)
    const url = `${origin}${path}`
    const canonical = frontmatter.layout === 'tutorial' && /^https:\/\//.test(frontmatter.original_url) ? frontmatter.original_url : url
    const image = new URL(frontmatter.ogImage || '/og-image.png', origin).href
    const search = path === '/search'
    frontmatter.head = [
      ['link', { rel: 'canonical', href: canonical }],
      ['meta', { property: 'og:title', content: page.title || siteName }],
      ['meta', { property: 'og:description', content: page.description || siteDescription }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:image', content: image }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
      ...(search ? [['meta', { name: 'robots', content: 'noindex' }]] : []),
      ...(frontmatter.layout === 'note' ? [['script', { type: 'application/ld+json' }, JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        mainEntityOfPage: url,
        headline: frontmatter.title,
        description: frontmatter.description,
        datePublished: frontmatter.date,
        dateModified: frontmatter.updated || frontmatter.date,
        author: { '@type': 'Person', name: '凌', url: `${origin}/about` },
        image,
      }).replaceAll('<', '\\u003c')]] : []),
    ]
  },
  sitemap: {
    hostname: origin,
    transformItems(items) {
      return items.filter(item => !['/search', '/404'].includes(new URL(item.url, origin).pathname))
        .map(item => ({ ...item, lastmod: modified.get(new URL(item.url, origin).pathname) }))
    },
  },
  async buildEnd(config) {
    const notes = await loadArticles('note').load()
    const entries = notes.map(note => {
      const url = xml(origin + note.url)
      return `<item><title>${xml(note.title)}</title><link>${url}</link><guid isPermaLink="false">${url}</guid><pubDate>${new Date(note.date).toUTCString()}</pubDate><description>${xml(note.description)}</description>${note.tags.map(tag => `<category>${xml(tag)}</category>`).join('')}</item>`
    }).join('\n')
    const updated = notes[0] ? `<lastBuildDate>${new Date(notes[0].date).toUTCString()}</lastBuildDate>` : ''
    await writeFile(join(config.outDir, 'feed.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0"><channel><title>${xml(siteName)}</title><link>${origin}</link><description>${xml(siteDescription)}</description><language>zh-CN</language>${updated}\n${entries}\n</channel></rss>\n`)
  },
})
