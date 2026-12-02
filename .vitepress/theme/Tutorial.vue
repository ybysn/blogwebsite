<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { data as chapters } from './tutorial.data'
import PostNav from './PostNav.vue'

const props = defineProps<{ path: string }>()
const { frontmatter } = useData()
const groups = [
  { id: 'guide', title: '课程导读' }, { id: 'stage-1', title: '入门与原型' },
  { id: 'stage-2', title: '全栈开发' }, { id: 'stage-3', title: '进阶开发' }, { id: 'appendix', title: '附录' },
].map(group => ({ ...group, chapters: chapters.filter(chapter => chapter.url === `/tutorial/${group.id}` || chapter.url.startsWith(`/tutorial/${group.id}/`)) }))
const ordered = groups.flatMap(group => group.chapters)
const current = computed(() => ordered.findIndex(chapter => chapter.url === props.path))
</script>

<template>
  <section v-if="frontmatter.layout === 'tutorial-index'" class="collection">
    <a :href="withBase('/reprints/')">转载</a>
    <h1>Easy-Vibe AI 编程教程</h1>
    <p>Datawhale 与社区贡献者的 AI 编程实战教程。</p>
    <p><a href="https://datawhalechina.github.io/easy-vibe/">阅读原版课程</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a></p>
    <div class="category-grid tutorial-groups">
      <a v-for="group in groups.filter(item => item.chapters.length)" :key="group.id" class="category-card" :href="withBase(group.chapters[0].url)">
        <h2>{{ group.title }}</h2><span>{{ group.chapters.length }} 章</span>
      </a>
    </div>
  </section>
  <div v-else class="course-layout">
    <nav class="course-catalog" aria-label="教程目录">
      <input id="course-catalog-toggle" type="checkbox" class="course-catalog-check" aria-controls="course-catalog-body">
      <label for="course-catalog-toggle" class="course-catalog-toggle btn btn-ghost">教程目录</label>
      <div id="course-catalog-body" class="course-catalog-body">
        <a :href="withBase('/tutorial/')">Easy-Vibe</a>
        <details v-for="group in groups" :key="group.id" :open="path.startsWith(`/tutorial/${group.id}`)">
          <summary>{{ group.title }}</summary>
          <a v-for="chapter in group.chapters" :key="chapter.url" :href="withBase(chapter.url)" :aria-current="chapter.url === path ? 'page' : undefined">{{ chapter.title }}</a>
        </details>
      </div>
    </nav>
    <article class="post-article course-article">
      <header class="article-heading"><h1>{{ frontmatter.title }}</h1></header>
      <Content class="prose article-content" />
      <aside class="tutorial-attribution" aria-label="转载来源">
        <p>改编自 Datawhale 与社区贡献者的 <a href="https://github.com/datawhalechina/easy-vibe">Easy-Vibe</a>。本版调整了排版和组件，采用 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>。</p>
        <a v-if="frontmatter.original_url" :href="frontmatter.original_url">阅读原文</a>
      </aside>
      <PostNav v-if="current >= 0" :previous="ordered[current - 1]" :next="ordered[current + 1]" />
    </article>
  </div>
</template>
