<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AvalonTopBar from '../components/AvalonTopBar.vue'
import { PLAYER_ROWS, makeRoomCode } from '../avalon/engine'
import { ROLE_ART } from '../avalon/roleArt'

interface SavedInvite {
  code: string
}

const selectedCount = ref(5)
const savedInvite = ref<SavedInvite | null>(null)

function rememberInvite(code: string) {
  try {
    window.localStorage.setItem('lbclub-avalon-last-invite', JSON.stringify({ code }))
  } catch {
    // 隐私模式下存不了也没关系：邀请链接本身已经带着牌桌号。
  }
}

function createRoom() {
  const code = makeRoomCode()
  rememberInvite(code)
  window.location.hash = `#/avalon/room/${code}?n=${selectedCount.value}`
}

function createPhoneRoom() {
  const code = makeRoomCode()
  rememberInvite(code)
  window.location.hash = `#/avalon/room/${code}?n=${selectedCount.value}&self=1`
}

function joinTable() {
  window.location.hash = savedInvite.value ? `#/avalon/join/${savedInvite.value.code}` : '#/avalon/join'
}

function startBotGame() {
  const code = makeRoomCode()
  window.location.hash = `#/avalon/room/${code}?n=${selectedCount.value}&ai=1`
}

function resumeInvite() {
  if (!savedInvite.value) return
  window.location.hash = `#/avalon/join/${savedInvite.value.code}`
}

onMounted(() => {
  try {
    const raw = window.localStorage.getItem('lbclub-avalon-last-invite')
    if (raw) {
      const value = JSON.parse(raw) as SavedInvite
      if (typeof value.code === 'string' && /^[A-Z0-9]{4,10}$/.test(value.code)) savedInvite.value = value
    }
  } catch {
    savedInvite.value = null
  }
})
</script>

<template>
  <div class="ag-page">
    <AvalonTopBar label="AVALON / LIVE" />

    <main class="container ag-play">
      <section class="ag-quick-join" aria-label="直接入座">
        <div>
          <p class="ag-mini-index">直接入座</p>
          <h2>已经有人开牌桌？</h2>
          <p>点开朋友的邀请链接，再点「点击入座」。</p>
        </div>
        <button class="btn btn-primary ag-quick-join-btn" type="button" @click="joinTable">
          点击入座 <span>→</span>
        </button>
      </section>

      <section class="ag-play-hero">
        <div>
          <p class="section-index">阿瓦隆 · 在线牌桌</p>
          <p class="ag-overline">阿瓦隆 · 标准版</p>
          <h1>阿瓦隆<span>在线牌桌</span></h1>
          <p class="ag-lead">
            点开邀请链接，各自入座就能发牌。<br />
            不用主持人，5–10 人围坐一桌。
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
            <p class="ag-mini-index">01 / 创建牌桌</p>
            <h2>开一张新牌桌</h2>
            <p>选好人数，开一张牌桌。</p>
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

          <button class="btn btn-ghost ag-create-btn" type="button" @click="createRoom">
            用电脑当公共牌桌：开一张新桌 <span>→</span>
          </button>
          <button class="btn btn-ghost ag-phone-host-btn" type="button" @click="createPhoneRoom">
            只有手机：用这台手机开桌并自己入座 <span>→</span>
          </button>
          <p class="ag-fineprint">牌桌在玩家页面之间直连，无需注册。</p>
        </article>

        <article class="ag-panel ag-guide-panel">
          <p class="ag-mini-index">02 / 怎么玩</p>
          <h2>怎么开局</h2>
          <ol class="ag-howto">
            <li><span>1</span><div><strong>开一张牌桌</strong><p>选 5–10 人，这一屏就是大家的公共牌桌。</p></div></li>
            <li><span>2</span><div><strong>点击入座</strong><p>把开桌后出现的邀请链接发给朋友；每个人打开链接点「点击入座」就自动分配空位。人齐后自动发牌，身份只发到各自手机，不会出现在公共页面。</p></div></li>
            <li><span>3</span><div><strong>按提示走完一夜</strong><p>看身份 → 轮流发言 → 组队 → 投票 → 出任务牌 → 刺杀，规则、倒计时和阶段提示都在手机上。</p></div></li>
          </ol>
          <div class="ag-guide-links">
            <a href="#/avalon">先读一遍规则手册 <span>↗</span></a>
            <button v-if="savedInvite" type="button" @click="resumeInvite">进入正在开桌的牌桌 →</button>
          </div>
        </article>
      </section>

      <section class="ag-panel ag-ai-panel" aria-label="与机器人游戏">
        <div class="ag-ai-copy">
          <p class="ag-mini-index">03 / 和机器人玩</p>
          <h2>与机器人游戏</h2>
          <p>
            一个人也能出牌。你坐 01 号位，其余 {{ selectedCount - 1 }} 个座位由人机玩家补齐：
            它们会看身份、轮流发言、组队、投票、出任务牌，并在三次任务成功后参与指认梅林。
          </p>
          <div class="ag-ai-points">
            <span><b>1</b> 名真人</span>
            <span><b>{{ selectedCount - 1 }}</b> 个机器人</span>
            <span>基础角色局</span>
          </div>
        </div>
        <div class="ag-ai-action">
          <div class="ag-ai-emoji" aria-hidden="true">AI</div>
          <button class="btn btn-ghost ag-ai-btn" type="button" @click="startBotGame">
            与 AI 对战 <span>→</span>
          </button>
          <small>按上方选定的 {{ selectedCount }} 人局开始</small>
        </div>
      </section>

      <section class="ag-play-notes">
        <p><strong>标准版能玩什么：</strong>5–10 人标准流程、8 个基础角色、任务成功/失败判定与终局公开身份；每轮有轮流发言、讨论聊天和倒计时。</p>
        <p><strong>本局自定义规则：</strong>平民只能投赞成票，奥伯伦只能投反对票。</p>
        <p><strong>人机对战：</strong>不用等人，1 名真人 + 最多 9 个机器人也能走完整局。</p>
        <p><strong>还暂时没有：</strong>扩展角色、账号系统、语音。</p>
      </section>
    </main>
  </div>
</template>
