<script setup lang="ts">
import { withBase } from 'vitepress'
import type { Article } from '../site'

defineProps<{ previous?: Article; next?: Article }>()
</script>

<template>
  <nav v-if="previous || next" class="related-pages" aria-label="相邻内容">
    <a v-if="previous" :href="withBase(previous.url)"><span>上一篇</span>{{ previous.title }}</a>
    <a v-if="next" :href="withBase(next.url)"><span>下一篇</span>{{ next.title }}</a>
  </nav>
</template>
