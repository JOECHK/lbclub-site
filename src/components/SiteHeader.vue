<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const links = [
  { id: 'home', label: '首页' },
  { id: 'posts', label: '文章' },
  { id: 'projects', label: '项目' },
  { id: 'boardgames', label: '桌游' },
  { id: 'about', label: '关于' },
]

const scrolled = ref(false)
const menuOpen = ref(false)
const active = ref('home')

let observer: IntersectionObserver | undefined

function onScroll() {
  scrolled.value = window.scrollY > 10
}

function go(id: string) {
  active.value = id
  menuOpen.value = false
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })

  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) active.value = entry.target.id
      })
    },
    { rootMargin: '-35% 0px -55% 0px' },
  )
  links.forEach((link) => {
    const el = document.getElementById(link.id)
    if (el) observer?.observe(el)
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  observer?.disconnect()
})
</script>

<template>
  <header class="site-header" :class="{ scrolled }">
    <div class="container header-inner">
      <a class="brand" href="#home" aria-label="LBCLUB 首页" @click="go('home')">
        <span class="brand-mark">LB</span>
        <span class="brand-text">LBCLUB<small>// personal site</small></span>
      </a>

      <nav class="nav" :class="{ open: menuOpen }">
        <a
          v-for="link in links"
          :key="link.id"
          :href="`#${link.id}`"
          :class="{ active: active === link.id }"
          @click="go(link.id)"
        >
          {{ link.label }}
        </a>
      </nav>

      <a class="header-cta" href="#contact" @click="menuOpen = false">联系我 <span>↗</span></a>
      <button
        class="menu-btn"
        type="button"
        aria-label="打开菜单"
        @click="menuOpen = !menuOpen"
      >
        ☰
      </button>
    </div>
  </header>
</template>
