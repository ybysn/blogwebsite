<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'

const props = defineProps<{ dark: boolean }>()
const container = ref<HTMLElement>()
const options = {
  repo: 'ybysn/blogwebsite',
  'repo-id': 'R_kgDOSr9obw',
  category: 'Announcements',
  'category-id': 'DIC_kwDOSr9ob84C-JXI',
  mapping: 'pathname',
  'reactions-enabled': '1',
  'emit-metadata': '0',
  'input-position': 'top',
  lang: 'zh-CN',
  loading: 'lazy',
}
const theme = () => props.dark ? 'dark_dimmed' : 'light'

onMounted(() => {
  const script = document.createElement('script')
  script.src = 'https://giscus.app/client.js'
  script.async = true
  script.crossOrigin = 'anonymous'
  for (const [key, value] of Object.entries({ ...options, theme: theme() })) script.setAttribute(`data-${key}`, value)
  container.value?.append(script)
})

watch(() => props.dark, () => {
  container.value?.querySelector<HTMLIFrameElement>('iframe.giscus-frame')?.contentWindow?.postMessage({ giscus: { setConfig: { theme: theme() } } }, 'https://giscus.app')
})
</script>

<template>
  <section class="comments" aria-labelledby="comments-title">
    <h2 id="comments-title">评论</h2>
    <div ref="container"></div>
  </section>
</template>
