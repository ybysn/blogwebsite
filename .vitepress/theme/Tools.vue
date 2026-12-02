<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { convertTool, tools } from './tool-actions'

const props = defineProps<{ tool?: string }>()
const selected = computed(() => tools.find(item => item.id === props.tool))
const input = ref(props.tool === 'color' ? '#3451b2' : '')
const output = ref('')
const error = ref('')
const status = ref('')

function convert(action: string) {
  if (!selected.value) return
  status.value = ''
  error.value = ''
  try {
    const id = selected.value.id
    if (id === 'timestamp' && action === '当前时间') input.value = String(Math.floor(Date.now() / 1000))
    const result = convertTool(id, input.value, action)
    output.value = id === 'uuid' && action === '生成' ? [result, ...output.value.split('\n').filter(Boolean)].slice(0, 20).join('\n') : result
  } catch (failure) {
    output.value = ''
    error.value = failure instanceof Error ? failure.message : '转换失败。'
  }
}

async function copy() {
  try { await navigator.clipboard.writeText(output.value); status.value = '已复制' }
  catch { status.value = '无法访问剪贴板，请手动复制。' }
}

function clear() { input.value = ''; output.value = ''; error.value = ''; status.value = '' }
onMounted(() => {
  if (selected.value?.id === 'uuid') convert('生成')
  if (selected.value?.id === 'color') convert('转换')
})
</script>

<template>
  <section class="tools-page">
    <template v-if="!selected">
      <h1>工具</h1>
      <div class="category-grid">
        <a v-for="item in tools" :key="item.id" class="category-card" :href="withBase(`/tools/${item.id}`)"><h2>{{ item.name }}</h2><p>{{ item.description }}</p></a>
      </div>
    </template>
    <template v-else>
      <p><a :href="withBase('/tools')">全部工具</a></p>
      <h1>{{ selected.name }}</h1>
      <p>{{ selected.description }}</p>
      <div class="tool-panel">
        <div class="tool-actions">
          <button v-for="action in selected.actions" :key="action" class="btn btn-primary btn-sm" type="button" @click="convert(action)">{{ action }}</button>
          <button v-if="selected.id !== 'uuid'" class="btn btn-ghost btn-sm" type="button" @click="clear">清空</button>
        </div>
        <div class="tool-grid">
          <div v-if="selected.id !== 'uuid'"><label for="tool-input" class="tool-label">输入</label><textarea id="tool-input" v-model="input" class="tool-textarea" rows="6" spellcheck="false"></textarea></div>
          <div><label for="tool-output" class="tool-label">输出</label><textarea id="tool-output" :value="output" class="tool-textarea" rows="6" readonly></textarea></div>
        </div>
        <p v-if="error" role="alert" class="tool-status-err">{{ error }}</p>
        <button v-if="output" type="button" class="btn btn-ghost btn-sm" @click="copy">复制</button>
        <span role="status">{{ status }}</span>
      </div>
    </template>
  </section>
</template>
