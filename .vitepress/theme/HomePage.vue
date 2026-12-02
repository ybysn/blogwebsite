<script setup lang="ts">
import { withBase } from 'vitepress'
import { data as notes } from './notes.data'
import { categories } from '../site'

const latest = notes.slice(0, 5)
const topics = categories.map(category => ({ ...category, count: notes.filter(note => note.category === category.id).length }))
</script>

<template>
  <div class="hero-section-wrap">
    <div class="hero-gradient-bg" aria-hidden="true"></div>
    <section class="hero-section">
      <div class="hero-inner">
        <div class="hero-copy">
          <p class="hero-greeting">你好，我是</p>
          <h1 class="hero-name hero-gradient-text">凌</h1>
          <p class="hero-tagline">一个对技术、代码和精彩世界充满好奇的探索者。</p>
          <p class="hero-description">记录自托管、开发工具、Windows 和编程实践。</p>
          <div class="hero-ctas">
            <a class="cta-primary" :href="withBase('/notes/')">开始阅读</a>
            <a class="cta-secondary" :href="withBase('/about')">关于我</a>
          </div>
        </div>
        <section v-if="latest.length" class="hero-side hero-latest" aria-labelledby="latest-title">
          <div class="hero-latest-head">
            <h2 id="latest-title" class="hero-latest-title">最近更新</h2>
            <a class="hero-latest-all" :href="withBase('/notes/')">查看全部</a>
          </div>
          <ul class="hero-latest-list">
            <li v-for="(note, index) in latest" :key="note.url">
              <a class="hero-latest-item" :href="withBase(note.url)">
                <span class="hero-latest-index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
                <span class="hero-latest-body">
                  <span class="hero-latest-item-title">{{ note.title }}</span>
                  <span class="hero-latest-meta"><time :datetime="note.date">{{ note.date }}</time> {{ categories.find(topic => topic.id === note.category)?.name }}</span>
                </span>
              </a>
            </li>
          </ul>
        </section>
      </div>
    </section>
  </div>
  <div v-if="latest.length" class="home-stats">
    <span class="home-stat"><strong>{{ notes.length }}</strong> 篇笔记</span>
    <span class="home-stat"><strong>{{ topics.length }}</strong> 个主题</span>
    <span class="home-stat">更新于 <time :datetime="latest[0].date"><strong>{{ latest[0].date }}</strong></time></span>
  </div>
  <section class="home-categories" aria-labelledby="topics-title">
    <div class="home-categories-head"><h2 id="topics-title" class="home-categories-title">按主题浏览</h2></div>
    <div class="category-grid">
      <a v-for="topic in topics" :key="topic.id" class="category-card" :href="withBase(topic.url)">
        <div class="category-card-top"><h3 class="category-card-title">{{ topic.name }}</h3><span class="category-card-count">{{ topic.count }} 篇</span></div>
        <p class="category-card-desc">{{ topic.description }}</p>
      </a>
    </div>
  </section>
</template>
