<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Peer from 'peerjs'
import type { DataConnection } from 'peerjs'
import AvalonTopBar from '../components/AvalonTopBar.vue'
import {
  getPlayerRow,
  hostPeerId,
  type MissionChoice,
  type PlayerView,
} from '../avalon/engine'
import { isHostMessage, type ClientAction } from '../avalon/protocol'
import { ROLE_ART } from '../avalon/roleArt'

const props = defineProps<{ roomCode: string }>()

const view = ref<PlayerView | null>(null)
const connectionState = ref<'connecting' | 'connected' | 'reconnecting' | 'waiting' | 'error'>('connecting')
const connectionMessage = ref('正在寻找牌桌…')
const notice = ref('')
const seating = ref(false)
const seatRequested = ref(false)
const yourName = ref('')
const selectedTeam = ref<number[]>([])
const selectedTarget = ref<number | null>(null)
const speechDraft = ref('')
const chatDraft = ref('')
const nowMs = ref(Date.now())
let clockTimer: number | null = null
let nameTouched = false

let peer: Peer | null = null
let conn: DataConnection | null = null
let retryTimer: number | null = null
let stallTimer: number | null = null
let disposed = false

const client = computed(() => view.value?.state ?? null)
const mySeat = computed(() => view.value?.seat ?? -1)
const myPlayer = computed(() => client.value?.players[mySeat.value] ?? null)
const seatedCount = computed(() => client.value?.players.filter((player) => player.connected).length ?? 0)
const knowledgeLists = computed(() => view.value?.role?.knowledge.filter((item) => item.seats.length > 0) ?? [])
const isLeader = computed(() => client.value?.phase === 'team' && client.value.leader === mySeat.value)
const requiredTeam = computed(() => {
  if (!client.value) return 0
  return getPlayerRow(client.value.count).sizes[Math.max(0, client.value.round - 1)] ?? 0
})
const isMissionMember = computed(() => !!client.value && client.value.team.includes(mySeat.value))
const voteRestriction = computed<'approve' | 'reject' | null>(() => {
  const roleId = view.value?.role?.id
  if (roleId === 'servant') return 'approve'
  if (roleId === 'oberon') return 'reject'
  return null
})
const secondsLeft = computed(() => {
  const state = client.value
  if (!state || state.phaseEndsAt === null || state.phase === 'ended') return null
  return Math.max(0, Math.ceil((state.phaseEndsAt - nowMs.value) / 1000))
})
const roundChat = computed(() => {
  const state = client.value
  if (!state) return []
  return state.chatLog.filter((message) => message.round === state.round).slice(-15)
})

const connectionText = computed(() => {
  if (connectionState.value === 'connected') return '已连接牌桌'
  if (connectionState.value === 'waiting') return '等待牌桌开张'
  if (connectionState.value === 'error') return '连接失败'
  if (connectionState.value === 'reconnecting') return '重新连接中…'
  return '正在入座…'
})

function seatLabel(seat: number): string {
  return String(seat + 1).padStart(2, '0')
}

function seatName(seat: number): string {
  return client.value?.players[seat]?.name ?? `座位 ${seat + 1}`
}

function sendAction(action: ClientAction) {
  if (!conn || !conn.open) {
    notice.value = '与房主的连接断开了，正在重试…'
    return
  }
  notice.value = ''
  conn.send(action)
}

let clientId = ''

function freshClientId(): string {
  const bytes = new Uint8Array(16)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('')
}

function ensureClientId(): string {
  if (clientId) return clientId
  try {
    const existing = window.sessionStorage.getItem('lbclub-avalon-client-id')
    if (existing) {
      clientId = existing
      return clientId
    }
    clientId = freshClientId()
    window.sessionStorage.setItem('lbclub-avalon-client-id', clientId)
    return clientId
  } catch {
    clientId = freshClientId()
    return clientId
  }
}

function handleHostMessage(raw: unknown) {
  if (!isHostMessage(raw)) return
  if (raw.type === 'error') {
    notice.value = raw.message
    seating.value = false
    if (!view.value) seatRequested.value = false
    return
  }
  view.value = raw.view
  connectionState.value = 'connected'
  connectionMessage.value = ''
  notice.value = ''
  seating.value = false
  if (!nameTouched && !yourName.value) {
    yourName.value = raw.view.state.players[raw.view.seat]?.name ?? ''
  }
}

function scheduleReconnect() {
  if (disposed || retryTimer !== null) return
  retryTimer = window.setTimeout(() => {
    retryTimer = null
    connect()
  }, 1600)
}

function sendJoin() {
  if (!conn || !conn.open) return
  seating.value = true
  conn.send({
    type: 'join',
    room: props.roomCode,
    clientId: ensureClientId(),
    name: yourName.value.trim() || undefined,
  } satisfies ClientAction)
}

function takeSeat() {
  seatRequested.value = true
  sendJoin()
}

const SLOW_CONNECT_SECONDS = 8
const connectStartedAt = ref(0)
const connectingSeconds = computed(() => {
  void nowMs.value
  if (connectionState.value === 'connected' || !connectStartedAt.value) return 0
  return Math.max(0, Math.floor((Date.now() - connectStartedAt.value) / 1000))
})

function connect() {
  if (disposed) return
  if (retryTimer !== null) {
    window.clearTimeout(retryTimer)
    retryTimer = null
  }
  if (peer) {
    try {
      peer.destroy()
    } catch {
      // A destroyed peer is already enough.
    }
  }
  conn = null
  seating.value = false
  connectStartedAt.value = Date.now()
  connectionState.value = view.value ? 'reconnecting' : 'connecting'
  if (!view.value) connectionMessage.value = '正在寻找牌桌，请保持这个页面打开…'

  const current = new Peer({ debug: 0 })
  peer = current
  current.on('open', () => {
    if (current !== peer) return
    const dataConnection = current.connect(hostPeerId(props.roomCode), { reliable: true })
    conn = dataConnection
    dataConnection.on('open', () => {
      if (current !== peer) return
      connectionState.value = 'connected'
      connectionMessage.value = ''
      if (view.value || seatRequested.value) sendJoin()
    })
    dataConnection.on('data', (data: unknown) => {
      if (current === peer) handleHostMessage(data)
    })
    dataConnection.on('close', () => {
      if (current !== peer) return
      seating.value = false
      connectionState.value = 'reconnecting'
      connectionMessage.value = '与房主的连接断开了，正在重连…'
      scheduleReconnect()
    })
    dataConnection.on('error', () => {
      if (current !== peer) return
      connectionState.value = 'reconnecting'
      connectionMessage.value = '连接有点不稳，正在重连…'
      scheduleReconnect()
    })
  })
  current.on('error', (error) => {
    if (current !== peer || disposed) return
    if (error.type === 'peer-unavailable') {
      connectionState.value = 'waiting'
      connectionMessage.value = '还没找到开着的牌桌。请确认大屏已经打开，正在自动重试…'
    } else if (error.type === 'browser-incompatible') {
      connectionState.value = 'error'
      connectionMessage.value = '当前浏览器不支持 WebRTC，请换用新版 Chrome 或 Edge。'
      return
    } else {
      connectionState.value = 'reconnecting'
      connectionMessage.value = '连接有点不稳，正在重连…'
    }
    scheduleReconnect()
  })
  current.on('disconnected', () => {
    if (current !== peer || disposed) return
    try {
      current.reconnect()
    } catch {
      scheduleReconnect()
    }
  })
}

function saveName() {
  const name = yourName.value.replace(/\s+/g, ' ').trim().slice(0, 12)
  if (!name) return
  yourName.value = name
  nameTouched = true
  try {
    window.localStorage.setItem('lbclub-avalon-name', name)
  } catch {
    // Private mode can refuse storage; a name is still sent for this session.
  }
  sendAction({ type: 'rename', name })
}

function acknowledge() {
  sendAction({ type: 'ackRole' })
}

function toggleTeam(seat: number) {
  if (selectedTeam.value.includes(seat)) {
    selectedTeam.value = selectedTeam.value.filter((item) => item !== seat)
  } else if (selectedTeam.value.length < requiredTeam.value) {
    selectedTeam.value = [...selectedTeam.value, seat]
  }
}

function submitTeam() {
  sendAction({ type: 'selectTeam', team: [...selectedTeam.value] })
}

function vote(approve: boolean) {
  sendAction({ type: 'vote', approve })
}

function playMission(choice: MissionChoice) {
  sendAction({ type: 'mission', choice })
}

function submitAssassination() {
  if (selectedTarget.value === null) return
  sendAction({ type: 'assassinate', target: selectedTarget.value })
}

function submitSpeech() {
  const text = speechDraft.value.trim()
  if (!text) return
  sendAction({ type: 'chat', text })
  speechDraft.value = ''
}

function skipSpeech() {
  sendAction({ type: 'passSpeech' })
}

function sendChatMessage() {
  const text = chatDraft.value.trim()
  if (!text) return
  sendAction({ type: 'chat', text })
  chatDraft.value = ''
}

watch(
  () => (client.value ? `${client.value.phase}|${client.value.round}|${client.value.leader}` : ''),
  () => {
    selectedTeam.value = []
    selectedTarget.value = null
    speechDraft.value = ''
    chatDraft.value = ''
  },
)

onMounted(() => {
  try {
    window.localStorage.setItem('lbclub-avalon-last-invite', JSON.stringify({ code: props.roomCode }))
    window.localStorage.removeItem('lbclub-avalon-last-seat')
    const storedName = window.localStorage.getItem('lbclub-avalon-name')
    if (storedName) {
      yourName.value = storedName
      nameTouched = true
    }
  } catch {
    // Storage is optional convenience only.
  }
  ensureClientId()
  connect()
  clockTimer = window.setInterval(() => {
    nowMs.value = Date.now()
  }, 250)
  // 如果 PeerJS 一直卡在“正在入座”，每隔 12 秒换一个新的信令连接再试一次。
  stallTimer = window.setInterval(() => {
    if (disposed || connectionState.value === 'connected') return
    if (connectStartedAt.value && Date.now() - connectStartedAt.value > 12000) connect()
  }, 4000)
})

onBeforeUnmount(() => {
  disposed = true
  if (stallTimer !== null) window.clearInterval(stallTimer)
  if (retryTimer !== null) window.clearTimeout(retryTimer)
  if (clockTimer !== null) window.clearInterval(clockTimer)
  conn?.close()
  peer?.destroy()
  peer = null
})
</script>

<template>
  <div class="ag-page ag-seat-page">
    <AvalonTopBar label="MY SEAT" />

    <main class="container ag-seat-main">
      <header class="ag-seat-head">
        <div>
          <span class="ag-seat-pill">{{ mySeat >= 0 ? '座位 ' + seatLabel(mySeat) : connectionState === 'connected' ? '等待点击入座' : '正在寻找牌桌' }}</span>
          <p>在线牌桌 · {{ connectionText }}</p>
        </div>
        <span class="ag-connection-dot" :class="connectionState"></span>
        <span v-if="secondsLeft !== null" class="ag-seat-timer" :class="{ 'ag-timer-low': secondsLeft <= 10 }">⏱ {{ secondsLeft }}s</span>
      </header>

      <p v-if="notice" class="ag-notice" role="status">{{ notice }}</p>

      <section v-if="!client" class="ag-center-card">
        <template v-if="connectionState === 'connected'">
          <p class="section-index">ONE CLICK TO YOUR SEAT</p>
          <h1>点击入座</h1>
          <p>找到正在等待的牌桌了。点一下，系统会自动分配一个空位。</p>
          <button class="btn btn-primary ag-take-seat-btn" type="button" :disabled="seating" @click="takeSeat">
            {{ seating ? '正在入座…' : '点击入座 →' }}
          </button>
        </template>
        <template v-else>
          <p class="ag-spinner">◌</p>
          <p class="section-index">FINDING A TABLE</p>
          <h1>正在找桌…</h1>
          <p>{{ connectionMessage }}</p>
          <p v-if="connectingSeconds >= SLOW_CONNECT_SECONDS">已等 {{ connectingSeconds }} 秒，网络有点慢。连接会自动重试，也可以点下面的按钮马上重试。</p>
          <button
            v-if="connectionState === 'error' || connectingSeconds >= SLOW_CONNECT_SECONDS"
            class="btn btn-primary"
            type="button"
            @click="connect"
          >
            {{ connectionState === 'error' ? '重新连接' : '马上重试' }}
          </button>
        </template>
      </section>

      <template v-else>
        <div v-if="connectionState !== 'connected'" class="ag-reconnect-banner">{{ connectionMessage || '正在重新连接牌桌…' }}</div>

        <aside
          v-if="view?.role && client.phase !== 'lobby'"
          class="ag-identity-dock"
          :class="view.role.camp"
          aria-label="你的身份与已知信息（仅你可见）"
        >
          <div class="ag-identity-head">
            <div class="ag-identity-portrait">
              <img :src="ROLE_ART[view.role.id]" alt="" aria-hidden="true" />
            </div>
            <div class="ag-identity-title">
              <small>YOUR ROLE · 你的身份（仅你可见）</small>
              <strong>{{ view.role.name }} <span>{{ view.role.en }}</span></strong>
            </div>
            <span class="ag-identity-camp">{{ view.role.camp === 'good' ? '好人阵营' : '邪恶阵营' }}</span>
          </div>
          <div v-if="knowledgeLists.length" class="ag-identity-knowledge">
            <p v-for="item in knowledgeLists" :key="item.label">
              <span class="ag-identity-knowledge-label">{{ item.label }}</span>
              <span v-for="seatNo in item.seats" :key="seatNo" class="ag-identity-known-seat">
                <b>{{ seatLabel(seatNo) }}</b>{{ seatName(seatNo) }}
              </span>
            </p>
          </div>
          <p v-else class="ag-identity-none">这张身份牌没有额外的已知信息</p>
        </aside>

        <section v-if="client.phase === 'lobby'" class="ag-seat-section">
          <p class="ag-mini-index">WELCOME TO THE ROUND TABLE</p>
          <h1>你已入座，等其他人</h1>
          <p class="ag-stage-lead">
            你的座位是 <strong>{{ seatLabel(mySeat) }} 号</strong> · 已入座 <strong>{{ seatedCount }} / {{ client.count }}</strong> 人。<br />
            人齐后自动发牌，这里会显示只属于你的身份牌。
          </p>
          <div class="ag-name-row">
            <label for="ag-seat-name">你的称呼</label>
            <div>
              <input id="ag-seat-name" v-model="yourName" maxlength="12" autocomplete="off" @keyup.enter="saveName" />
              <button type="button" class="ag-small-btn" @click="saveName">保存</button>
            </div>
          </div>
          <p class="ag-fineprint">别把手机递给别人看。身份只会出现在这台设备上。</p>
        </section>

        <section v-else-if="client.phase === 'reveal' && view?.role" class="ag-seat-section ag-role-reveal">
          <p class="ag-mini-index">ROUND 1 · YOUR SECRET ROLE</p>
          <h1>只给你看</h1>
          <article class="ag-role-card" :class="view.role.camp">
            <div class="ag-role-portrait">
              <img :src="ROLE_ART[view.role.id]" :alt="view.role.name" />
            </div>
            <div class="ag-role-card-top">
              <span>{{ view.role.camp === 'good' ? 'GOOD / 好人阵营' : 'EVIL / 坏人阵营' }}</span>
              <span>{{ view.role.en }}</span>
            </div>
            <h2>{{ view.role.name }}</h2>
            <p>{{ view.role.summary }}</p>
            <blockquote>{{ view.role.hint }}</blockquote>
            <div v-if="knowledgeLists.length" class="ag-knowledge">
              <p v-for="item in knowledgeLists" :key="item.label">
                <strong>{{ item.label }}</strong>
                <span v-for="seatNo in item.seats" :key="seatNo" class="ag-knowledge-seat">
                  {{ seatLabel(seatNo) }} · {{ seatName(seatNo) }}
                </span>
              </p>
            </div>
            <p v-else class="ag-knowledge-empty">这张身份牌没有额外的开局信息。</p>
          </article>
          <button class="btn btn-primary ag-ack-btn" type="button" :disabled="myPlayer?.ready" @click="acknowledge">
            {{ myPlayer?.ready ? '✓ 已确认 · 等待其他玩家' : '我已记住，进入发言 →' }}
          </button>
          <p class="ag-warn-line">看完请收起手机，别让身边的人看到屏幕。</p>
        </section>

        <section v-else-if="client.phase === 'speech'" class="ag-seat-section ag-seat-speech">
          <p class="ag-mini-index">ROUND {{ client.round }} / 5 · ROUND-TABLE SPEECH</p>
          <h1 v-if="client.speechSeat === mySeat">轮到你发言</h1>
          <h1 v-else>轮到 {{ seatName(client.speechSeat ?? client.leader) }} 发言</h1>
          <p class="ag-stage-lead">
            <template v-if="client.speechSeat === mySeat">说说你的判断或建议；发送后自动把发言棒交给下一位。</template>
            <template v-else>先听听别人的想法。轮到你时，手机会自动切换成发言输入框。</template>
          </p>
          <p class="ag-progress-text" :class="{ 'ag-timer-low': secondsLeft !== null && secondsLeft <= 10 }">发言顺序 {{ client.speechPosition }} / {{ client.count }} · ⏱ {{ secondsLeft ?? '—' }}s</p>
          <div class="ag-chat-panel">
            <p class="ag-chat-title">💬 本轮发言</p>
            <div class="ag-chat-feed">
              <p v-for="message in roundChat" :key="message.id">
                <b>{{ seatLabel(message.seat) }} · {{ seatName(message.seat) }}</b>
                <span>{{ message.text }}</span>
              </p>
              <p v-if="!roundChat.length" class="ag-chat-empty">还没有人发言。</p>
            </div>
          </div>
          <template v-if="client.speechSeat === mySeat">
            <textarea v-model="speechDraft" class="ag-chat-input" maxlength="200" placeholder="说说你的判断…（最多 200 字）"></textarea>
            <div class="ag-chat-actions">
              <button type="button" class="btn btn-primary" :disabled="!speechDraft.trim()" @click="submitSpeech">发送发言</button>
              <button type="button" class="btn btn-ghost" @click="skipSpeech">交棒 · 跳过</button>
            </div>
          </template>
        </section>

        <section v-else-if="client.phase === 'team' && isLeader" class="ag-seat-section">
          <p class="ag-mini-index">ROUND {{ client.round }} / 5 · YOU ARE THE LEADER</p>
          <h1>轮到你选人</h1>
          <p class="ag-stage-lead">
            你是第 {{ client.round }} 次任务的队长。请选出 <strong>{{ requiredTeam }}</strong> 名队员。
          </p>
          <div class="ag-pick-grid">
            <button
              v-for="player in client.players"
              :key="player.seat"
              type="button"
              class="ag-pick-btn"
              :class="{ picked: selectedTeam.includes(player.seat), self: player.seat === mySeat }"
              @click="toggleTeam(player.seat)"
            >
              <span>{{ player.avatar }}</span>
              <strong>{{ seatLabel(player.seat) }} · {{ player.name }}</strong>
              <small>{{ player.seat === mySeat ? '你自己' : player.isBot ? '人机' : player.connected ? '在线' : '离线' }}</small>
            </button>
          </div>
          <div class="ag-pick-footer">
            <strong>{{ selectedTeam.length }} / {{ requiredTeam }} 已选</strong>
            <button class="btn btn-primary" type="button" :disabled="selectedTeam.length !== requiredTeam" @click="submitTeam">
              提交队伍 <span>→</span>
            </button>
          </div>
          <p v-if="client.rejectCount >= 4" class="ag-warn-strip">本轮已连续否决 4 次：你的队伍直接进入任务，不用投票。</p>
        </section>

        <section v-else-if="client.phase === 'team'" class="ag-seat-section">
          <p class="ag-mini-index">ROUND {{ client.round }} / 5 · TEAM BUILDING</p>
          <h1>等 {{ seatName(client.leader) }} 队长选人</h1>
          <p class="ag-stage-lead">
            第 {{ client.round }} 次任务需要 <strong>{{ requiredTeam }}</strong> 名队员。队长正在手机上挑选。
          </p>
          <div v-if="client.rejectCount > 0" class="ag-warn-strip">连续否决 {{ client.rejectCount }} / 4</div>
        </section>

        <section v-else-if="client.phase === 'vote'" class="ag-seat-section">
          <p class="ag-mini-index">ROUND {{ client.round }} / 5 · TEAM VOTE</p>
          <h1>请投出你的一票</h1>
          <p class="ag-stage-lead">队长 {{ seatName(client.leader) }} 提名了这支队伍：</p>
          <div class="ag-team-strip">
            <span v-for="seatNo in client.team" :key="seatNo">{{ client.players[seatNo].avatar }} {{ seatLabel(seatNo) }} · {{ client.players[seatNo].name }}</span>
          </div>
          <div v-if="view?.yourVote === null" class="ag-vote-buttons">
            <button type="button" class="btn btn-primary" :disabled="voteRestriction === 'reject'" @click="vote(true)">赞成</button>
            <button type="button" class="btn btn-ghost" :disabled="voteRestriction === 'approve'" @click="vote(false)">反对</button>
          </div>
          <p v-else class="ag-your-vote">你已投票：<strong>{{ view?.yourVote ? '赞成' : '反对' }}</strong>，等其他人…</p>
          <p v-if="voteRestriction === 'approve'" class="ag-vote-rule">自定义规则：你是平民，只能投赞成票。</p>
          <p v-else-if="voteRestriction === 'reject'" class="ag-vote-rule">自定义规则：你是奥伯伦，只能投反对票。</p>
          <p class="ag-progress-text">已投 {{ client.voteCount }} / {{ client.count }}</p>
        </section>

        <section v-else-if="client.phase === 'discussion'" class="ag-seat-section ag-seat-discussion">
          <p class="ag-mini-index">ROUND {{ client.round }} / 5 · VOTE REVEAL</p>
          <h1>投票结果</h1>
          <p class="ag-stage-lead">
            {{ client.voteResult?.passed ? '提案通过。' : '提案被否决。' }} 对局中只公布合计票数，终局后可查看投票表。
          </p>
          <div class="ag-vote-tally" :class="client.voteResult?.passed ? 'good' : 'failed'">
            <span class="ag-vote-verdict">{{ client.voteResult?.passed ? '通过' : '否决' }}</span>
            <strong>赞成 {{ client.voteResult?.yesCount ?? 0 }} 票</strong>
            <span>反对 {{ client.voteResult?.noCount ?? 0 }} 票</span>
          </div>
          <p class="ag-vote-private">🔒 对局中只公开合计票数 · 终局后可查投票表</p>
          <div class="ag-discussion-block">
            <p class="ag-mini-index">DISCUSSION · 讨论阶段</p>
            <h2>请先讨论，再继续</h2>
            <p>票数已经公布。说说你的判断，听听其他人的想法；讨论结束后，由房主大屏点击“讨论结束”。</p>
          </div>
          <div class="ag-chat-panel ag-discussion-chat">
            <p class="ag-chat-title">💬 讨论发言 <span>剩 {{ secondsLeft ?? '—' }} 秒</span></p>
            <div class="ag-chat-feed">
              <p v-for="message in roundChat" :key="message.id">
                <b>{{ seatLabel(message.seat) }} · {{ seatName(message.seat) }}</b>
                <span>{{ message.text }}</span>
              </p>
              <p v-if="!roundChat.length" class="ag-chat-empty">还没有讨论发言，先说两句吧。</p>
            </div>
            <div class="ag-chat-actions">
              <textarea v-model="chatDraft" class="ag-chat-input" maxlength="200" placeholder="说点什么…（会同步到大屏）"></textarea>
              <button type="button" class="btn btn-primary" :disabled="!chatDraft.trim()" @click="sendChatMessage">发送</button>
            </div>
          </div>
        </section>

        <section v-else-if="client.phase === 'mission'" class="ag-seat-section">
          <p class="ag-mini-index">ROUND {{ client.round }} / 5 · MISSION</p>
          <h1>第 {{ client.round }} 次任务</h1>
          <div class="ag-team-strip">
            <span v-for="seatNo in client.team" :key="seatNo">{{ client.players[seatNo].avatar }} {{ seatLabel(seatNo) }} · {{ client.players[seatNo].name }}</span>
          </div>
          <template v-if="isMissionMember && view?.yourMissionChoice === null">
            <p class="ag-stage-lead">你是任务队员。请选择要交出的任务牌：</p>
            <div class="ag-mission-buttons">
              <button type="button" class="btn btn-primary" @click="playMission('success')">成功</button>
              <button v-if="view?.role?.camp === 'evil'" type="button" class="btn ag-btn-fail" @click="playMission('fail')">失败</button>
            </div>
            <p v-if="view?.role?.camp !== 'evil'" class="ag-fineprint">你是好人阵营，只能交“成功”。</p>
          </template>
          <p v-else-if="isMissionMember" class="ag-your-vote">
            你已提交：<strong>{{ view?.yourMissionChoice === 'success' ? '成功' : '失败' }}</strong>，等其他人…
          </p>
          <p v-else class="ag-stage-lead">你不在这次任务的队伍里，安静等待结果。</p>
          <p class="ag-progress-text">任务牌已提交 {{ client.missionSubmittedCount }} / {{ client.team.length }}</p>
        </section>

        <section v-else-if="client.phase === 'assassination'" class="ag-seat-section">
          <p class="ag-mini-index">FINAL ACT · ASSASSINATION</p>
          <h1>三次任务成功，进入刺杀</h1>
          <template v-if="view?.role?.camp === 'evil'">
            <p class="ag-stage-lead">你是邪恶阵营。请与队友在手机上共同决定：谁才是梅林？</p>
            <div class="ag-pick-grid">
              <button
                v-for="player in client.players"
                :key="player.seat"
                type="button"
                class="ag-pick-btn"
                :class="{ picked: selectedTarget === player.seat }"
                :disabled="player.seat === mySeat"
                @click="selectedTarget = player.seat"
              >
                <span>{{ player.avatar }}</span>
                <strong>{{ seatLabel(player.seat) }} · {{ player.name }}</strong>
                <small>{{ player.seat === mySeat ? '这是你' : '指认梅林' }}</small>
              </button>
            </div>
            <button class="btn btn-primary ag-ack-btn" type="button" :disabled="selectedTarget === null" @click="submitAssassination">
              指认 {{ selectedTarget === null ? '梅林' : seatName(selectedTarget) }} <span>→</span>
            </button>
          </template>
          <p v-else class="ag-stage-lead">邪恶阵营正在黑暗中指认梅林。请屏住呼吸，等待最后的答案。</p>
        </section>

        <section v-else-if="client.phase === 'ended'" class="ag-seat-section ag-seat-ending">
          <p class="ag-mini-index">GAME OVER</p>
          <h1>{{ client.winner === 'good' ? '好人阵营获胜' : '坏人阵营获胜' }}</h1>
          <p v-if="client.assassinHit === true" class="ag-stage-lead">
            {{ seatName(client.assassinTarget ?? 0) }} 被指认为梅林——猜中了。坏人翻盘。
          </p>
          <p v-else-if="client.assassinHit === false" class="ag-stage-lead">
            {{ seatName(client.assassinTarget ?? 0) }} 不是梅林。梅林活了下来，好人获胜。
          </p>
          <p v-else class="ag-stage-lead">三次任务失败，坏人完成了破坏。</p>
          <div class="ag-seat-self-role">
            <small>你的身份</small>
            <strong>{{ view?.role?.name }} · {{ view?.role?.en }}</strong>
          </div>
          <details v-if="client.fullVoteTable?.length" class="ag-seat-vote-table">
            <summary>查看本局投票表</summary>
            <table>
              <thead>
                <tr>
                  <th>玩家</th>
                  <th v-for="proposal in client.fullVoteTable" :key="proposal.id">提案 {{ proposal.id }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="player in client.players" :key="player.seat">
                  <td>{{ seatLabel(player.seat) }} {{ player.name }}</td>
                  <td v-for="proposal in client.fullVoteTable" :key="proposal.id">
                    {{ proposal.yes.includes(player.seat) ? '赞成' : proposal.no.includes(player.seat) ? '反对' : '—' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </details>
          <p class="ag-progress-text">本局身份已公开 · 等房主开下一局</p>
          <a class="btn btn-ghost" href="#boardgames">回到桌面游戏角</a>
        </section>

      </template>
    </main>
  </div>
</template>
