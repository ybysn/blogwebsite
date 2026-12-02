<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import HomePage from './HomePage.vue'
import NoteList from './NoteList.vue'
import PostNav from './PostNav.vue'
import { data as notes } from './notes.data'
import { categories, siteName } from '../site'

const Tutorial = defineAsyncComponent(() => import('./Tutorial.vue'))
const Comments = defineAsyncComponent(() => import('./Comments.vue'))
const Tools = defineAsyncComponent(() => import('./Tools.vue'))
const Search = defineAsyncComponent(() => import('./Search.vue'))
const { frontmatter, page } = useData()
const path = computed(() => '/' + page.value.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, ''))
const currentIndex = computed(() => notes.findIndex(note => note.url === path.value))
const topic = computed(() => categories.find(category => category.id === frontmatter.value.category))
const noteList = computed(() => frontmatter.value.category ? notes.filter(note => note.category === frontmatter.value.category) : notes)
const headings = computed(() => (page.value.headers || []).flatMap(heading => [heading, ...(heading.children || [])]))
const main = ref<HTMLElement>()
const menu = ref(false)
const dark = ref(false)
const font = ref('sans')
let preference: MediaQueryList | undefined

const navigation = [
  { name: '首页', url: '/', match: /^\/$/ },
  { name: '搜索', url: '/search', match: /^\/search$/ },
  { name: '笔记', url: '/notes/', match: /^\/(notes|posts)(\/|$)/ },
  { name: '转载', url: '/reprints/', match: /^\/(reprints|tutorial)(\/|$)/ },
  { name: '工具', url: '/tools', match: /^\/tools(\/|$)/ },
  { name: '关于', url: '/about', match: /^\/about$/ },
]

function readPreference(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function writePreference(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* Apply for this page session. */ }
}

function applyTheme(value: boolean) {
  dark.value = value
  document.documentElement.classList.toggle('dark', value)
}

function systemTheme(event: MediaQueryListEvent) {
  if (!['dark', 'light'].includes(readPreference('theme') || '')) applyTheme(event.matches)
}

function toggleTheme() {
  applyTheme(!dark.value)
  writePreference('theme', dark.value ? 'dark' : 'light')
}

function applyFont(value: string) {
  font.value = value
  document.documentElement.dataset.articleFont = value
  writePreference('article-font', value)
}

onMounted(() => {
  const saved = readPreference('theme')
  preference = matchMedia('(prefers-color-scheme: dark)')
  applyTheme(saved === 'dark' || (saved !== 'light' && preference.matches))
  font.value = document.documentElement.dataset.articleFont || 'sans'
  preference.addEventListener('change', systemTheme)
})
onUnmounted(() => preference?.removeEventListener('change', systemTheme))
watch(path, () => { menu.value = false })
</script>

<template>
  <a class="skip-link" href="#main" @click="main?.focus()">跳到正文</a>
  <header class="site-header">
    <div class="nav-inner">
      <a class="nav-logo" :href="withBase('/')">{{ siteName }}</a>
      <div class="header-actions">
        <nav class="nav-links" aria-label="主导航">
          <a v-for="item in navigation" :key="item.url" class="nav-link" :href="withBase(item.url)" :aria-current="item.match.test(path) ? 'true' : undefined">{{ item.name }}</a>
        </nav>
        <details class="font-dropdown">
          <summary class="dark-toggle" aria-label="正文字体">Aa</summary>
          <div class="font-options" role="group" aria-label="正文字体">
            <button v-for="option in [{ key: 'sans', label: '默认' }, { key: 'serif', label: '宋体' }, { key: 'kai', label: '楷体' }]" :key="option.key" type="button" :aria-pressed="font === option.key" @click="applyFont(option.key)">{{ option.label }}</button>
          </div>
        </details>
        <button class="dark-toggle" type="button" :aria-label="dark ? '切换浅色模式' : '切换深色模式'" @click="toggleTheme"><span aria-hidden="true">{{ dark ? '☀' : '☾' }}</span></button>
        <button class="nav-hamburger" type="button" :aria-label="menu ? '关闭菜单' : '打开菜单'" :aria-expanded="menu" @click="menu = !menu" @keydown.esc="menu = false">
          <span v-for="line in 3" :key="line" class="nav-hamburger-line"></span>
        </button>
      </div>
    </div>
    <nav v-if="menu" class="nav-mobile-menu" aria-label="手机导航" @keydown.esc="menu = false">
      <a v-for="item in navigation" :key="item.url" class="nav-mobile-link" :href="withBase(item.url)" :aria-current="item.match.test(path) ? 'true' : undefined">{{ item.name }}</a>
    </nav>
  </header>

  <main id="main" ref="main" class="site-main" tabindex="-1">
    <article v-if="page.isNotFound"><h1>找不到这个页面</h1><p><a :href="withBase('/')">返回首页</a></p></article>
    <HomePage v-else-if="frontmatter.layout === 'home'" />
    <div v-else-if="frontmatter.layout === 'note'" class="post-layout">
      <nav v-if="headings.length > 1" class="toc" aria-label="本篇目录">
        <details open>
          <summary class="toc-title">本篇目录</summary>
          <ul class="toc-list">
            <li v-for="heading in headings" :key="heading.slug" class="toc-item" :class="{ 'toc-l3': heading.level === 3 }">
              <a class="toc-link" :href="heading.link">{{ heading.title }}</a>
            </li>
          </ul>
        </details>
      </nav>
      <article class="post-article" :key="path">
        <a :href="withBase(topic?.url || '/notes/')">{{ topic?.name || '笔记' }}</a>
        <header class="article-heading">
          <h1>{{ frontmatter.title }}</h1>
          <div class="article-meta"><time :datetime="frontmatter.date">{{ frontmatter.date }}</time>
            <a v-for="tag in frontmatter.tags" :key="tag" class="chip" :href="withBase(`/search?q=${encodeURIComponent(tag)}`)">{{ tag }}</a>
          </div>
        </header>
        <Content class="prose article-content" />
        <PostNav v-if="currentIndex >= 0" :previous="notes[currentIndex + 1]" :next="notes[currentIndex - 1]" />
        <Comments v-if="path.startsWith('/posts/')" :key="path" :dark="dark" />
      </article>
    </div>
    <section v-else-if="frontmatter.layout === 'notes'" class="collection">
      <h1>{{ frontmatter.title }}</h1>
      <p v-if="frontmatter.description">{{ frontmatter.description }}</p>
      <nav class="topic-links" aria-label="笔记主题">
        <a v-if="topic" :href="withBase('/notes/')">全部笔记</a>
        <a v-for="category in categories" :key="category.id" class="chip" :href="withBase(category.url)" :aria-current="category.id === topic?.id ? 'page' : undefined">{{ category.name }}</a>
      </nav>
      <NoteList :notes="noteList" />
    </section>
    <Tutorial v-else-if="['tutorial', 'tutorial-index'].includes(frontmatter.layout)" :key="path" :path="path" />
    <Search v-else-if="frontmatter.layout === 'search'" />
    <Tools v-else-if="frontmatter.layout === 'tools'" :key="path" :tool="frontmatter.tool" />
    <article v-else class="prose article-content"><Content /></article>
  </main>

  <footer class="site-footer">
    <div class="footer-top"><a class="footer-logo" :href="withBase('/')">{{ siteName }}</a><p class="footer-desc">凌的原创技术笔记</p></div>
    <div class="footer-grid">
      <div><h2 class="footer-col-title">阅读</h2><a class="footer-col-link" :href="withBase('/notes/')">笔记</a><a class="footer-col-link" :href="withBase('/reprints/')">转载</a></div>
      <div><h2 class="footer-col-title">站点</h2><a class="footer-col-link" :href="withBase('/tools')">工具</a><a class="footer-col-link" :href="withBase('/about')">关于</a></div>
      <div><h2 class="footer-col-title">订阅</h2><a class="footer-col-link" :href="withBase('/feed.xml')">RSS Feed</a><a class="footer-col-link" href="https://github.com/ybysn">GitHub</a></div>
    </div>
    <div class="footer-bottom">© 凌</div>
  </footer>
</template>
