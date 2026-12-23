<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SiteHeader from './components/SiteHeader.vue'
import HeroSection from './components/HeroSection.vue'
import TickerBar from './components/TickerBar.vue'
import PostsSection from './components/PostsSection.vue'
import ProjectSection from './components/ProjectSection.vue'
import AboutSection from './components/AboutSection.vue'
import ContactSection from './components/ContactSection.vue'
import PostModal from './components/PostModal.vue'
import { posts, type Post } from './data/posts'

const activePost = ref<Post | null>(null)

function openPost(post: Post) {
  activePost.value = post
  document.body.classList.add('modal-open')
}

function closePost() {
  activePost.value = null
  document.body.classList.remove('modal-open')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && activePost.value) closePost()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.classList.remove('modal-open')
})
</script>

<template>
  <div class="bg-grid"></div>
  <div class="bg-glow"></div>

  <SiteHeader />

  <main>
    <HeroSection />
    <TickerBar />
    <PostsSection :posts="posts" @select="openPost" />
    <ProjectSection />
    <AboutSection />
    <ContactSection />
  </main>

  <footer>
    <div class="container footer-inner">
      <span>© 2026 LBCLUB · built with curiosity</span>
      <a href="#home">回到顶部 ↑</a>
    </div>
  </footer>

  <PostModal :post="activePost" @close="closePost" />
</template>