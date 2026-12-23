<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AvalonTopBar from '../components/AvalonTopBar.vue'
import { PLAYER_ROWS, makeRoomCode } from '../avalon/engine'
import { ROLE_ART } from '../avalon/roleArt'

interface SavedSeat {
  code: string
  seat: number
  key: string
}

const selectedCount = ref(5)
const savedSeat = ref<SavedSeat | null>(null)

function createRoom() {
  const code = makeRoomCode()
  window.location.hash = `#/avalon/room/${code}?n=${selectedCount.value}`
}

function resumeSeat() {
  if (!savedSeat.value) return
  window.location.hash = `#/avalon/seat/${savedSeat.value.code}/${savedSeat.value.seat + 1}?key=${encodeURIComponent(savedSeat.value.key)}`
}

onMounted(() => {
  try {
    const raw = window.localStorage.getItem('lbclub-avalon-last-seat')
    if (raw) {
      const value = JSON.parse(raw) as SavedSeat
      if (value.code && Number.isInteger(value.seat) && value.key) savedSeat.value = value
    }
  } catch {
    savedSeat.value = null
  }
})
</script>

<template>
  <div class="ag-page">
    <AvalonTopBar label="AVALON / LIVE" />

    <main class="container ag-play">
      <section class="ag-play-hero">
        <div>
          <p class="section-index">BOARD GAMES / 01 / ONLINE</p>
          <p class="ag-overline">THE RESISTANCE: AVALON · 基础版</p>
          <h1>阿瓦隆<span>在线开局</span></h1>
          <p class="ag-lead">
            一台电脑开房间，每个人用自己的手机看身份。<br />
            没有主持人，没有淘汰，5–10 人围坐一桌就能开始。
          </p>
        </div>
        <div class="ag-play-art" aria-hidden="true">
          <span class="ag-play-moon"></span>
          <figure class="ag-play-card ag-play-card--merlin">
            <img :src="ROLE_ART.merlin" alt="" />
            <figcaption><small>GOOD · 好人</small><strong>梅林</strong></figcaption>
          </figure>
          <figure class="ag-play-card ag-play-card--morgana">
            <img :src="ROLE_ART.morgana" alt="" />
            <figcaption><small>EVIL · 坏人</small><strong>莫甘娜</strong></figcaption>
          </figure>
          <figure class="ag-play-card ag-play-card--assassin">
            <img :src="ROLE_ART.assassin" alt="" />
            <figcaption><small>EVIL · 坏人</small><strong>刺客</strong></figcaption>
          </figure>
          <p class="ag-play-oath">圆桌之上 · 无人可信</p>
        </div>
      </section>

      <section class="ag-play-grid" aria-label="开始一局阿瓦隆">
        <article class="ag-panel ag-create-panel">
          <div class="ag-panel-head">
            <p class="ag-mini-index">01 / CREATE</p>
            <h2>开一个新房间</h2>
            <p>选好人数，打开房间大屏。每位玩家的手机都会有一个专属座位二维码。</p>
          </div>

          <fieldset class="ag-count-field">
            <legend>本局人数</legend>
            <div class="ag-count-options">
              <button
                v-for="row in PLAYER_ROWS"
                :key="row.players"
                type="button"
                class="ag-count-btn"
                :class="{ active: selectedCount === row.players }"
                :aria-pressed="selectedCount === row.players"
                @click="selectedCount = row.players"
              >
                <strong>{{ row.players }}</strong><span>人</span>
              </button>
            </div>
          </fieldset>

          <div class="ag-count-preview">
            <span>好人 {{ PLAYER_ROWS.find((row) => row.players === selectedCount)?.good }} 人</span>
            <i>·</i>
            <span>坏人 {{ PLAYER_ROWS.find((row) => row.players === selectedCount)?.evil }} 人</span>
            <i>·</i>
            <span>基础角色</span>
          </div>

          <button class="btn btn-primary ag-create-btn" type="button" @click="createRoom">
            创建房间，打开大屏 <span>→</span>
          </button>
          <p class="ag-fineprint">房间只存在于当前大屏和玩家手机之间，无需注册账号。</p>
        </article>

        <article class="ag-panel ag-guide-panel">
          <p class="ag-mini-index">02 / HOW IT WORKS</p>
          <h2>怎么开局</h2>
          <ol class="ag-howto">
            <li><span>1</span><div><strong>电脑开房间</strong><p>选 5–10 人，把房间大屏留在电脑上。</p></div></li>
            <li><span>2</span><div><strong>扫码入座</strong><p>每个座位一个专属二维码。手机扫完就锁定座位，不能偷看别人的身份。</p></div></li>
            <li><span>3</span><div><strong>按提示走完一夜</strong><p>看身份 → 组队 → 投票 → 出任务牌 → 刺杀，规则和阶段提示都在手机上。</p></div></li>
          </ol>
          <div class="ag-guide-links">
            <a href="#/avalon">先读一遍规则手册 <span>↗</span></a>
            <button v-if="savedSeat" type="button" @click="resumeSeat">回到我上次的座位 #{{ savedSeat.seat + 1 }} →</button>
          </div>
        </article>
      </section>

      <section class="ag-play-notes">
        <p><strong>基础版能玩什么：</strong>5–10 人标准流程、8 个基础角色、任务成功/失败判定与终局公开身份。</p>
        <p><strong>还暂时没有：</strong>扩展角色、账号系统、自动主持与花式计时。</p>
      </section>
    </main>
  </div>
</template>
