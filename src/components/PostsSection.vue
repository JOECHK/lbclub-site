<script setup lang="ts">
import { vReveal } from '../directives/reveal'
import type { Post } from '../data/posts'

defineProps<{
  posts: Post[]
}>()

const emit = defineEmits<{
  select: [post: Post]
}>()
</script>

<template>
  <section id="posts" class="section container">
    <div v-reveal class="section-head reveal">
      <div>
        <p class="section-index">01 / POSTS</p>
        <h2 class="section-title">最近在写</h2>
      </div>
      <p class="section-note">一些折腾记录、前端笔记和生活碎片。点击卡片可以阅读全文。</p>
    </div>

    <div class="posts-grid">
      <button
        v-for="post in posts"
        :key="post.title"
        v-reveal
        class="post-card reveal"
        type="button"
        @click="emit('select', post)"
      >
        <div class="post-meta">
          <span class="post-tag">{{ post.tag }}</span>
          <span>{{ post.date }}</span>
          <span>·</span>
          <span>{{ post.read }}</span>
        </div>
        <h3>{{ post.title }}</h3>
        <p>{{ post.excerpt }}</p>
        <div class="post-foot">
          <span>阅读全文</span>
          <span class="read-more">→</span>
        </div>
      </button>
    </div>
  </section>
</template>