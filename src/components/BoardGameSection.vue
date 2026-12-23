<script setup lang="ts">
import { vReveal } from '../directives/reveal'
</script>

<template>
  <section id="boardgames" class="section container">
    <div v-reveal class="section-head reveal">
      <div>
        <p class="section-index">03 / BOARD GAMES</p>
        <h2 class="section-title">桌游角</h2>
      </div>
      <p class="section-note">不写代码的时候，换一种方式动脑。</p>
    </div>

    <div v-reveal class="avalon-entry reveal">
      <div class="avalon-entry-copy">
        <p class="avalon-entry-kicker"><span>FEATURED GAME</span><span>NO. 01</span></p>
        <h3>阿瓦隆 <span>AVALON</span></h3>
        <p class="avalon-entry-desc">
          忠臣与爪牙的圆桌交锋。看懂规则，再找出那个不能被刺杀的梅林。
        </p>
        <div class="avalon-entry-tags">
          <span>5–10 人</span><span>20–30 分钟</span><span>隐藏身份</span><span>社交推理</span>
        </div>
        <div class="avalon-entry-actions">
          <a class="btn btn-primary avalon-entry-play" href="#/avalon/play">开一局 <b>→</b></a>
          <a class="avalon-entry-cta" href="#/avalon">进入规则手册 <b>→</b></a>
        </div>
      </div>

      <div class="avalon-entry-art" aria-hidden="true">
        <span class="avalon-ring"></span>
        <span class="avalon-ring avalon-ring-inner"></span>
        <span class="avalon-core">
          <small>ROUND TABLE</small>
          <strong>AVALON</strong>
        </span>
        <span v-for="seat in 5" :key="seat" class="avalon-seat" :style="{ '--seat': seat - 1 }"></span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.avalon-entry {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(250px, .65fr);
  align-items: center;
  gap: 28px;
  padding: 42px 46px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) + 2px);
  background: linear-gradient(120deg, #12161b 0%, #141b16 60%, rgba(199, 255, 74, .09) 100%);
  transition: border-color .25s, transform .25s;
}

.avalon-entry::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: linear-gradient(rgba(255, 255, 255, .025) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, .025) 1px, transparent 1px);
  background-size: 38px 38px;
  mask-image: linear-gradient(90deg, #000, transparent 75%);
  -webkit-mask-image: linear-gradient(90deg, #000, transparent 75%);
}

.avalon-entry:hover {
  border-color: rgba(199, 255, 74, .45);
  transform: translateY(-4px);
}

.avalon-entry-copy {
  position: relative;
  z-index: 1;
}

.avalon-entry-kicker {
  display: flex;
  gap: 18px;
  margin: 0 0 14px;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: .18em;
  color: var(--accent);
}

.avalon-entry-kicker span + span {
  color: var(--muted);
}

.avalon-entry h3 {
  margin: 0 0 12px;
  font-size: clamp(40px, 5vw, 62px);
  line-height: 1.05;
  letter-spacing: -.045em;
}

.avalon-entry h3 span {
  margin-left: 12px;
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: .18em;
  color: var(--muted);
}

.avalon-entry-desc {
  max-width: 520px;
  margin: 0 0 20px;
  color: #b1bcc8;
  font-size: 15px;
}

.avalon-entry-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 24px;
}

.avalon-entry-tags span {
  padding: 3px 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgba(255, 255, 255, .02);
  color: #aeb9c5;
  font-family: var(--mono);
  font-size: 10px;
}

.avalon-entry-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px;
}

.avalon-entry-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--accent);
  font-size: 14px;
  font-weight: 700;
}

.avalon-entry-cta b {
  display: inline-block;
  font-family: var(--mono);
  font-size: 17px;
  transition: transform .25s;
}

.avalon-entry:hover .avalon-entry-cta b {
  transform: translateX(4px);
}

.avalon-entry-art {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 250px;
}

.avalon-ring {
  position: absolute;
  width: 228px;
  height: 228px;
  border: 1px dashed rgba(199, 255, 74, .28);
  border-radius: 50%;
  animation: avalon-spin 50s linear infinite;
}

.avalon-ring-inner {
  width: 172px;
  height: 172px;
  border-style: solid;
  border-color: rgba(255, 255, 255, .08);
  animation-direction: reverse;
  animation-duration: 70s;
}

.avalon-core {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 122px;
  height: 122px;
  border: 1px solid #344336;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 30%, #1c2a20, #0c110e 75%);
  box-shadow: 0 0 50px rgba(199, 255, 74, .1), inset 0 0 30px rgba(199, 255, 74, .04);
}

.avalon-core small {
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: .14em;
  color: var(--muted);
}

.avalon-core strong {
  margin-top: 6px;
  font-size: 20px;
  letter-spacing: .08em;
  color: var(--accent);
}

.avalon-seat {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 11px;
  height: 11px;
  margin: -5.5px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 12px rgba(199, 255, 74, .55);
  transform: rotate(calc(var(--seat) * 72deg)) translateY(-114px) rotate(calc(var(--seat) * -72deg));
}

.avalon-seat:nth-child(5n + 2),
.avalon-seat:nth-child(5n + 4) {
  background: #ff8f8f;
  box-shadow: 0 0 12px rgba(255, 143, 143, .45);
}

@keyframes avalon-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 900px) {
  .avalon-entry {
    grid-template-columns: 1fr;
    padding: 34px 30px 28px;
  }

  .avalon-entry-art {
    display: none;
  }
}

@media (max-width: 680px) {
  .avalon-entry {
    padding: 28px 22px 26px;
  }

  .avalon-entry h3 span {
    display: block;
    margin: 6px 0 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .avalon-ring {
    animation: none;
  }
}
</style>
