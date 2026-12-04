import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { transform } from 'esbuild'

const toolSource = readFileSync(new URL('../.vitepress/theme/tool-actions.ts', import.meta.url), 'utf8')
const { code } = await transform(toolSource, { loader: 'ts', format: 'esm' })
const { convertTool } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)

const read = path => readFileSync(new URL(`../out/${path}`, import.meta.url), 'utf8')

test('legacy article URLs render and the unified index contains both kinds of notes', () => {
  const article = 'posts/self-hosted-vaultwarden-guide'
  const note = 'notes/data-structures/dsa-day01-python-objects'
  assert.match(read(`${article}.html`), /class="post-article"[\s\S]+Vaultwarden/)
  assert.match(read(`${note}.html`), /Python 对象与基础表达/)
  const index = read('notes/index.html')
  assert.ok(index.includes(`href="/${article}"`))
  assert.ok(index.includes(`href="/${note}"`))
  assert.ok(index.includes('dsa-day02-conditionals-loops'))
  assert.match(read('_redirects'), /^\/posts \/notes\/ 301$/m)
})

test('Markdown tables retain native headers inside a focusable scroll container', () => {
  const wrapper = /<div class="table-scroll" tabindex="0" role="group" aria-label="表格">\s*<table>\s*<thead>\s*<tr>\s*<th(?:\s[^>]*)?>/
  assert.match(read('notes/codex-cli-commands.html'), wrapper)
  assert.match(read('tutorial/stage-2/backend/modern-cli.html'), wrapper)
})

test('published metadata keeps permanent RSS GUIDs and real modification dates', () => {
  const item = 'https://blog.ybysn.org/posts/self-hosted-vaultwarden-guide'
  const feed = read('feed.xml')
  assert.ok(feed.includes(`<guid isPermaLink="false">${item}</guid>`))
  assert.match(feed, /<guid[^>]*>[^<]+\/notes\/data-structures\/dsa-day02-conditionals-loops<\/guid>/)
  const sitemap = read('sitemap.xml')
  assert.match(sitemap, /self-hosted-vaultwarden-guide<\/loc>\s*<lastmod>2026-05-30/)
  assert.doesNotMatch(sitemap, /\/search<\/loc>/)
  assert.match(read('search.html'), /name="robots" content="noindex"/)
})

test('tutorial output includes readable content and the migrated Vue demo', () => {
  const chapter = read('tutorial/appendix/8-artificial-intelligence/llm-principles.html')
  assert.match(chapter, /从 单词 到 矩阵/)
  assert.match(chapter, /id="matrix-text"/)
  assert.match(chapter, /CC BY-NC-SA 4\.0/)
  const scenarios = read('tutorial/stage-1/appendix-consumer-scenarios.html')
  assert.match(scenarios, /晨间仪式感唤醒助手/)
})

test('tools process valid inputs and reject malformed ones', () => {
  assert.equal(convertTool('json', '{"a":1}', '格式化'), '{\n  "a": 1\n}')
  assert.throws(() => convertTool('json', '{', '格式化'), /JSON/)
  const encoded = convertTool('base64', '你好', '编码')
  assert.equal(convertTool('base64', encoded, '解码'), '你好')
  assert.throws(() => convertTool('base64', '!!!', '解码'), /Base64/)
  assert.equal(convertTool('url', '%E4%BD%A0', '解码'), '你')
  assert.throws(() => convertTool('url', '%ZZ', '解码'), /URL/)
  assert.match(convertTool('uuid', '', '生成'), /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/)
  assert.match(convertTool('timestamp', '0', '转换'), /1970/)
  assert.throws(() => convertTool('timestamp', '100x', '转换'), /时间戳/)
  const jwt = ['{"alg":"none"}', '{"hello":"你好"}'].map(part => Buffer.from(part).toString('base64url')).join('.') + '.'
  assert.match(convertTool('jwt', jwt, '解码'), /你好/)
  assert.throws(() => convertTool('jwt', 'x.y', '解码'), /JWT/)
  assert.match(convertTool('color', '#f06', '转换'), /rgb\(255, 0, 102\)/)
  assert.throws(() => convertTool('color', '#ggg', '转换'), /HEX/)
})
