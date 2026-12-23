<script setup lang="ts">
import { vReveal } from '../directives/reveal'
</script>

<template>
  <section id="about" class="section container">
    <div class="about-grid">
      <div v-reveal class="about-sticky reveal">
        <p class="section-index">04 / ABOUT</p>
        <h2 class="section-title">关于我</h2>
      </div>

      <div v-reveal class="about-copy reveal">
        <p>
          你好，我是 <strong>Joe</strong>，一名前端开发者。日常写
          <span class="accent">Vue + TypeScript</span>，也喜欢研究各种有点没用的东西：硬件、游戏串流、AI
          工具和自动化。
        </p>
        <p>这个小站是我的数字角落，用来记录技术折腾和生活碎片。内容会慢慢长出来，不着急。</p>
        <p>如果你也对这些东西感兴趣，欢迎在 GitHub 找到我。</p>

        <div class="facts">
          <div class="fact"><b>FRONTEND</b><span>主力方向</span></div>
          <div class="fact"><b>∞</b><span>待折腾的念头</span></div>
          <div class="fact"><b>24/7</b><span>好奇心在线</span></div>
        </div>

        <div class="skill-block">
          <p class="skill-label">SKILLS / 工具箱</p>
          <div class="skill-list">
            <span>Vue 3</span><span>TypeScript</span><span>JavaScript</span><span>ECharts</span>
            <span>HTML / CSS</span><span>Git</span><span>Java</span><span>Node.js</span>
            <span>EasyTier</span><span>Sunshine</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
