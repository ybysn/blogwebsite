<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { withBase } from 'vitepress'
import Fuse from 'fuse.js'
import { data as notes } from './notes.data'
import { data as chapters } from './tutorial.data'

const query = ref('')
const index = new Fuse([...notes, ...chapters], {
  keys: [{ name: 'title', weight: 0.5 }, { name: 'description', weight: 0.3 }, { name: 'tags', weight: 0.2 }],
  threshold: 0.35,
  ignoreLocation: true,
})
const results = computed(() => query.value.trim() ? index.search(query.value.trim(), { limit: 20 }) : [])
const loadQuery = () => { query.value = new URLSearchParams(location.search).get('q') || '' }
onMounted(() => { loadQuery(); window.addEventListener('popstate', loadQuery) })
onUnmounted(() => window.removeEventListener('popstate', loadQuery))
</script>

<template>
  <section class="collection search-page">
    <h1>搜索</h1>
    <label for="site-search">搜索标题、摘要和标签</label>
    <div class="search-input-wrap"><input id="site-search" v-model="query" type="search" class="search-input-field"></div>
    <p v-if="!query.trim()">可搜索 {{ notes.length + chapters.length }} 篇笔记和教程。</p>
    <p v-else-if="!results.length" role="status">没有找到匹配内容。</p>
    <ul v-else class="note-list">
      <li v-for="{ item } in results" :key="item.url" class="card note-card">
        <p>{{ item.source ? '转载' : '原创笔记' }} · <time :datetime="item.date">{{ item.date }}</time></p>
        <h2><a :href="withBase(item.url)">{{ item.title }}</a></h2><p>{{ item.description }}</p>
      </li>
    </ul>
  </section>
</template>
