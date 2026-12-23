<script setup lang="ts">
import { vReveal } from '../directives/reveal'
</script>

<template>
  <section id="projects" class="section container">
    <div v-reveal class="section-head reveal">
      <div>
        <p class="section-index">02 / PROJECTS</p>
        <h2 class="section-title">项目 &amp; 折腾</h2>
      </div>
      <p class="section-note">正在做和做过的东西，想到新的就加进来。</p>
    </div>

    <div class="projects-grid">
      <article v-reveal class="project-card reveal">
        <span class="project-num">01</span>
        <h3>LBCLUB 个人网站</h3>
        <p>就是你正在看的这个站点。Vue 3 + TypeScript + Vite 构建，跟着 GitHub Pages 一起发布。</p>
        <div class="tags">
          <span>Vue 3</span><span>TypeScript</span><span>Vite</span><span>GitHub Pages</span>
        </div>
      </article>

      <article v-reveal class="project-card reveal">
        <span class="project-num">02</span>
        <h3>Sunshine 远程串流</h3>
        <p>用 Sunshine + VoidLink + EasyTier 把家里电脑串到 iPad，随时远程开游戏和搞开发。</p>
        <div class="tags"><span>Sunshine</span><span>VoidLink</span><span>EasyTier</span></div>
      </article>

      <article v-reveal class="project-card reveal">
        <span class="project-num">03</span>
        <h3>待补充的项目</h3>
        <p>这里留给你的下一个作品。可以是一个小工具、一个游戏，或者一次有趣的实验。</p>
        <div class="tags"><span>TODO</span><span>Side Project</span></div>
      </article>
    </div>
  </section>
</template>