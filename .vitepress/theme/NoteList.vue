<script setup lang="ts">
import { withBase } from 'vitepress'
import type { Article } from '../site'

defineProps<{ notes: Article[] }>()
</script>

<template>
  <ol v-if="notes.length" class="note-list">
    <li v-for="note in notes" :key="note.url" class="card note-card">
      <time :datetime="note.date">{{ note.date }}</time>
      <h2><a :href="withBase(note.url)">{{ note.title }}</a></h2>
      <p>{{ note.description }}</p>
    </li>
  </ol>
  <p v-else>目前没有笔记。</p>
</template>
