<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import SiteHeader from './components/SiteHeader.vue'
import HeroSection from './components/HeroSection.vue'
import TickerBar from './components/TickerBar.vue'
import PostsSection from './components/PostsSection.vue'
import ProjectSection from './components/ProjectSection.vue'
import BoardGameSection from './components/BoardGameSection.vue'
import AboutSection from './components/AboutSection.vue'
import ContactSection from './components/ContactSection.vue'
import PostModal from './components/PostModal.vue'
import AvalonPage from './pages/AvalonPage.vue'
import AvalonGamePage from './pages/AvalonGamePage.vue'
import { parseRoute, routeTitle, type AppRoute } from './avalon/routes'
import { posts, type Post } from './data/posts'

const activePost = ref<Post | null>(null)
const route = ref<AppRoute>({ name: 'home' })

function syncRoute() {
  const hash = window.location.hash
  const isRoute = hash.startsWith('#/')
  route.value = isRoute ? parseRoute(hash) : { name: 'home' }
  document.title = routeTitle(route.value)

  if (isRoute) {
    window.scrollTo(0, 0)
  } else if (hash) {
    nextTick(() => document.getElementById(hash.slice(1))?.scrollIntoView())
  }
}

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

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('hashchange', syncRoute)
  syncRoute()
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('hashchange', syncRoute)
  document.body.classList.remove('modal-open')
})
</script>

<template>
  <div class="bg-grid"></div>
  <div class="bg-glow"></div>

  <AvalonPage v-if="route.name === 'avalon-rules'" />
  <AvalonGamePage
    v-else-if="route.name === 'avalon-play' || route.name === 'avalon-room' || route.name === 'avalon-join'"
    :route="route"
  />

  <template v-else>
    <SiteHeader />

    <main>
      <HeroSection />
      <TickerBar />
      <PostsSection :posts="posts" @select="openPost" />
      <ProjectSection />
      <BoardGameSection />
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
</template>
