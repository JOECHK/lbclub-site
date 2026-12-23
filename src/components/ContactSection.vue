<script setup lang="ts">
import { vReveal } from '../directives/reveal'
</script>

<template>
  <section id="contact" class="contact-wrap container">
    <div v-reveal class="contact-card reveal">
      <p class="section-index">05 / CONTACT</p>
      <h2>有想法，就来聊聊。</h2>
      <p>不管是前端技术、硬件折腾，还是单纯想打个招呼，都欢迎。</p>
      <div class="contact-actions">
        <a class="btn btn-primary" href="https://github.com/JOECHK" target="_blank" rel="noopener">
          GitHub <span>↗</span>
        </a>
        <a class="btn btn-ghost" href="mailto:hello@lbclub.me">hello@lbclub.me</a>
      </div>
    </div>
  </section>
</template>
