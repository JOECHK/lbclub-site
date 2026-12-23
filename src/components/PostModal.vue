<script setup lang="ts">
import type { Post } from '../data/posts'

defineProps<{
  post: Post | null
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <Teleport to="body">
    <div
      v-if="post"
      class="modal open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      @click.self="emit('close')"
    >
      <article class="modal-card">
        <button class="modal-close" type="button" aria-label="关闭文章" @click="emit('close')">×</button>
        <div class="post-meta">
          <span class="post-tag">{{ post.tag }}</span>
          <span>{{ post.date }}</span>
          <span>·</span>
          <span>{{ post.read }}</span>
        </div>
        <h2 id="modal-title">{{ post.title }}</h2>
        <div class="modal-body" v-html="post.body"></div>
      </article>
    </div>
  </Teleport>
</template>