# 凌's Blog

The Vue 3 and VitePress static site uses the original blog's interface. The migration baseline is `blogwebsite-home-v2.zip`, cross-checked against the production sitemap and feed.

## Develop and verify

Use Node.js 22 and npm.

```sh
npm ci
npm run dev
npm run build
npm test
npm run preview
```

- `posts/` contains existing articles and topic routes. `notes/` contains the unified index and original learning notes. Published entries use `layout: note`, `published: true`, and an ISO `date`.
- `tutorial/` preserves the Easy-Vibe chapter URLs. `reprints/` introduces the series and provides the credits. Each chapter links to its upstream source under CC BY-NC-SA 4.0.
- The token-to-matrix Vue demo runs locally inside the LLM chapter. The industry and consumer scenario selectors link to their upstream demos from the corresponding chapters.
- Set `updated` to the date of a substantive revision. Put unpublished drafts under `drafts/`, which is excluded from the build.
- `.vitepress/config.ts` builds the sitemap, page metadata, and RSS feed. Existing post URLs remain RSS GUIDs. `public/_redirects` handles the retired `/posts` and `/tutorial/index` entry points.
- `public/fonts/` contains the same Inter Latin subset as the original site and its SIL Open Font License.

## Deployment

The build output is `out/`, matching the legacy site's Cloudflare Pages build output. Use `npm run build`. Preview the exact revision on the existing project before promoting it. Verify legacy links and redirects, the feed, search, tools, and the Giscus discussion mapping against the target host. Keep the preceding production deployment as the rollback target.

Cloudflare applies `public/_headers` and `public/_redirects` when serving static Pages assets. After the migration has been verified on the production host, trial an HTML cache rule on a small set of public routes. Verify CDN cache hits and content refresh after deployment. Adjust HSTS and CSP separately on the target account, beginning with a short HSTS policy and CSP Report-Only.
