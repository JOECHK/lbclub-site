<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), { label: 'ONLINE AVALON' })
</script>

<template>
  <header class="ag-bar">
    <div class="container ag-bar-inner">
      <a class="ag-brand" href="#home" aria-label="返回 LBCLUB 首页">
        <span class="brand-mark">LB</span>
        <span class="ag-brand-text">LBCLUB<small>// {{ label }}</small></span>
      </a>

      <nav class="ag-nav" aria-label="阿瓦隆在线导航">
        <a href="#/avalon">规则手册</a>
        <a href="#/avalon/play">在线开局</a>
      </nav>

      <a class="ag-back" href="#boardgames">← 桌游角</a>
    </div>
  </header>
</template>
