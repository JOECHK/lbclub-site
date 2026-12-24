<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Peer from 'peerjs'
import type { DataConnection } from 'peerjs'
import AvalonTopBar from '../components/AvalonTopBar.vue'
import {
  PHASE_LABEL,
  acknowledgeRole,
  assassinate,
  castVote,
  chooseTeam,
  continueAfterDiscussion,
  createRoom,
  getPlayerRow,
  hostPeerId,
  isEvilRole,
  missionSize,
  passSpeech,
  phaseDescription,
  sendChat,
  startGame,
  submitMission,
  timeoutAdvance,
  toClientState,
  toPlayerView,
  type GameState,
  type RoleId,
} from '../avalon/engine'
import { isClientAction, type ClientAction, type HostMessage } from '../avalon/protocol'
import { addBots, countBots, runBotStep } from '../avalon/bots'
import { ROLE_ART } from '../avalon/roleArt'

const props = defineProps<{ roomCode: string; playerCount: number; solo?: boolean }>()

const room = ref<GameState>(createRoom(props.roomCode.toUpperCase(), props.playerCount))
if (props.solo) addBots(room.value, room.value.count - 1)
const roles = ref<RoleId[]>([])
const peerStatus = ref<'starting' | 'ready' | 'error'>('starting')
const peerMessage = ref('')

let peer: Peer | null = null
let disposed = false
let botTimer: number | null = null
let clockTimer: number | null = null
let peerWatchdog: number | null = null
let peerRetryTimer: number | null = null
let autoStartTimer: number | null = null
let peerAttemptAt = 0
let peerReadyOnce = false
const connectingSeconds = ref(0)
const nowMs = ref(Date.now())
const connections = new Map<number, DataConnection>()
const seatOwners = new Map<number, string>()

const SLOW_CONNECT_SECONDS = 12
const HOST_WATCHDOG_MS = 20000

const connectedCount = computed(() => room.value.players.filter((player) => player.connected).length)
const remainingCount = computed(() => Math.max(0, room.value.count - connectedCount.value))
const readyCount = computed(() => room.value.players.filter((player) => player.ready).length)
const allConnected = computed(() => room.value.players.every((player) => player.connected))
const botCount = computed(() => countBots(room.value))
const missionSizeNow = computed(() => (room.value.round > 0 ? missionSize(room.value) : 0))
const votesNeeded = computed(() => Math.floor(room.value.count / 2) + 1)
const clientState = computed(() => toClientState(room.value, roles.value.length ? roles.value : null))
const latestMission = computed(() => room.value.missionHistory[room.value.missionHistory.length - 1] ?? null)
const revealedRoles = computed(() => clientState.value.revealedRoles ?? [])
const endStats = computed(() => ({
  proposals: clientState.value.proposalHistory.length,
  adopted: clientState.value.proposalHistory.filter((item) => item.passed).length,
  chats: clientState.value.chatLog.length,
  success: room.value.missionHistory.filter((item) => item.success).length,
  failed: room.value.missionHistory.filter((item) => !item.success).length,
}))
const secondsLeft = computed(() => {
  if (room.value.phaseEndsAt === null || room.value.phase === 'ended') return null
  return Math.max(0, Math.ceil((room.value.phaseEndsAt - nowMs.value) / 1000))
})
const roundChat = computed(() => room.value.chatLog.filter((message) => message.round === room.value.round).slice(-12))
const roundCards = computed(() =>
  Array.from({ length: 5 }, (_, index) => {
    const round = index + 1
    return {
      round,
      size: getPlayerRow(room.value.count).sizes[index],
      record: room.value.missionHistory.find((item) => item.round === round) ?? null,
    }
  }),
)

function seatLabel(seat: number): string {
  return String(seat + 1).padStart(2, '0')
}

function playerName(seat: number): string {
  return room.value.players[seat]?.name ?? `座位 ${seat + 1}`
}

function revealFor(seat: number) {
  return revealedRoles.value.find((item) => item.seat === seat)
}

function seatNames(seats: number[]): string {
  return seats.map((seat) => playerName(seat)).join(' · ')
}

function peerErrorText(type: string | undefined): string {
  if (type === 'unavailable-id') return '已经有一张牌桌在开了。请直接点「点击入座」；若要换桌，请先关掉原来的大屏再重试。'
  if (type === 'browser-incompatible') return '当前浏览器不支持 WebRTC，请换用新版 Chrome 或 Edge。'
  if (type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed') {
    return '信令服务暂时连不上。请检查网络后刷新本页。'
  }
  return `房间没能启动（${type || '未知网络错误'}）。请检查网络后刷新重试。`
}

function sendError(conn: DataConnection, message: string) {
  if (conn.open) conn.send({ type: 'error', message } satisfies HostMessage)
}

function sendState(conn: DataConnection, seat: number) {
  if (!conn.open) return
  conn.send({ type: 'state', view: toPlayerView(room.value, seat, roles.value.length ? roles.value : null) } satisfies HostMessage)
}

function broadcast() {
  for (const [seat, conn] of connections) sendState(conn, seat)
  queueBotStep()
}

function queueBotStep() {
  if (disposed || botTimer !== null) return
  const delay =
    room.value.phase === 'discussion'
      ? 4200
      : room.value.phase === 'speech'
        ? 1000 + Math.floor(Math.random() * 2000)
        : 650 + Math.floor(Math.random() * 1200)
  botTimer = window.setTimeout(() => {
    botTimer = null
    if (disposed || roles.value.length === 0) return
    if (runBotStep(room.value, roles.value)) broadcast()
  }, delay)
}

function seatForConnection(conn: DataConnection): number {
  for (const [seat, connection] of connections) {
    if (connection === conn) return seat
  }
  return -1
}

function seatForClient(clientId: string): number {
  for (const [seat, owner] of seatOwners) {
    if (owner === clientId) return seat
  }
  return -1
}

function dropConnection(conn: DataConnection) {
  const seat = seatForConnection(conn)
  if (seat < 0) return
  connections.delete(seat)
  room.value.players[seat].connected = false
  room.value.players[seat].ready = false
  clearAutoStart()
  broadcast()
}

function cleanName(value: string, seat: number): string {
  const name = value.replace(/\s+/g, ' ').trim().slice(0, 12)
  return name || `玩家 ${seat + 1}`
}

function acceptJoin(conn: DataConnection, action: Extract<ClientAction, { type: 'join' }>) {
  if (
    typeof action.room !== 'string' ||
    action.room.toUpperCase() !== room.value.code
  ) {
    sendError(conn, '这张牌桌的信息不匹配，请刷新页面后重试。')
    return
  }
  if (typeof action.clientId !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(action.clientId)) {
    sendError(conn, '入座请求无效，请刷新页面后重试。')
    return
  }

  let seat = seatForClient(action.clientId)
  if (seat < 0) {
    if (room.value.phase !== 'lobby') {
      sendError(conn, '本局已经开始，不能再新入座了。请等下一局。')
      return
    }
    seat = room.value.players.findIndex((player) => !player.connected)
    if (seat < 0) {
      sendError(conn, `房间已坐满（${room.value.count} / ${room.value.count}）。`)
      return
    }
    seatOwners.set(seat, action.clientId)
  }

  const old = connections.get(seat)
  if (old && old !== conn) old.close()
  connections.set(seat, conn)
  room.value.players[seat].connected = true
  if (typeof action.name === 'string' && action.name.trim()) {
    room.value.players[seat].name = cleanName(action.name, seat)
  }
  broadcast()
  if (allConnected.value && room.value.phase === 'lobby') scheduleAutoStart()
}

function handleData(conn: DataConnection, raw: unknown) {
  if (!isClientAction(raw)) return
  if (raw.type === 'join') {
    acceptJoin(conn, raw)
    return
  }
  const seat = seatForConnection(conn)
  if (seat < 0) {
    sendError(conn, '请先点击「点击入座」按钮入座。')
    return
  }

  let error: string | null = null
  switch (raw.type) {
    case 'rename':
      if (room.value.phase === 'lobby' && typeof raw.name === 'string') {
        room.value.players[seat].name = cleanName(raw.name, seat)
      }
      break
    case 'ackRole':
      error = acknowledgeRole(room.value, seat)
      break
    case 'selectTeam':
      error = chooseTeam(room.value, seat, Array.isArray(raw.team) ? raw.team : [])
      break
    case 'vote':
      error = castVote(room.value, seat, raw.approve === true, roles.value[seat])
      break
    case 'mission':
      error = submitMission(room.value, seat, raw.choice, isEvilRole(roles.value[seat]))
      break
    case 'assassinate':
      error = assassinate(room.value, seat, raw.target, roles.value)
      break
    case 'chat':
      error = sendChat(room.value, seat, typeof raw.text === 'string' ? raw.text : '')
      break
    case 'passSpeech':
      error = passSpeech(room.value, seat)
      break
  }
  if (error) sendError(conn, error)
  else broadcast()
}

function startHost() {
  if (disposed) return
  clearPeerWatchdog()
  clearPeerRetry()
  peerAttemptAt = Date.now()
  connectingSeconds.value = 0
  const current = new Peer(hostPeerId(room.value.code), { debug: 0 })
  peer = current
  current.on('open', () => {
    if (current !== peer || disposed) return
    peerReadyOnce = true
    peerStatus.value = 'ready'
    peerMessage.value = ''
    clearPeerWatchdog()
    broadcast()
  })
  current.on('connection', (conn) => {
    conn.on('data', (data: unknown) => handleData(conn, data))
    conn.on('close', () => dropConnection(conn))
    conn.on('error', () => dropConnection(conn))
  })
  current.on('error', (error) => {
    if (current !== peer || disposed) return
    if (peerReadyOnce && (error.type === 'network' || error.type === 'socket-error' || error.type === 'socket-closed' || error.type === 'server-error')) {
      // 已经连上过的房间只是信令掉线：保持现有桌面状态，让 PeerJS 自己重连，稍后刷新座位。
      reconnectHostSoon()
      return
    }
    peerStatus.value = 'error'
    peerMessage.value = peerErrorText(error.type)
    clearPeerWatchdog()
    if (error.type !== 'browser-incompatible') schedulePeerRetry()
  })
  current.on('disconnected', () => {
    if (current !== peer || disposed) return
    try {
      current.reconnect()
    } catch {
      reconnectHostSoon()
    }
  })
  // A stalled broker (common on flaky mobile networks) never fires anything: after a long wait,
  // retry with a fresh Peer instead of leaving the room screen frozen on “正在点亮圆桌…” forever.
  peerWatchdog = window.setTimeout(() => {
    peerWatchdog = null
    if (disposed || current !== peer || peerStatus.value === 'ready') return
    restartHost()
  }, HOST_WATCHDOG_MS)
}

function reconnectHostSoon() {
  if (disposed || peerWatchdog !== null) return
  peerWatchdog = window.setTimeout(() => {
    peerWatchdog = null
    if (disposed) return
    restartHost()
  }, 2500)
}

function clearPeerWatchdog() {
  if (peerWatchdog !== null) {
    window.clearTimeout(peerWatchdog)
    peerWatchdog = null
  }
}

function clearPeerRetry() {
  if (peerRetryTimer !== null) {
    window.clearTimeout(peerRetryTimer)
    peerRetryTimer = null
  }
}

function schedulePeerRetry() {
  clearPeerRetry()
  // 首次连信令服务失败也别让整个房间就此报废：停 2.5 秒换一条新连接自动再试。
  peerRetryTimer = window.setTimeout(() => {
    peerRetryTimer = null
    if (!disposed) restartHost()
  }, 2500)
}

function restartHost() {
  if (disposed) return
  clearPeerWatchdog()
  clearAutoStart()
  for (const conn of connections.values()) {
    try {
      conn.close()
    } catch {
      // 关闭旧连接只是清理，失败无关紧要。
    }
  }
  connections.clear()
  // 旧连接没了，座位要先标为空位，别人才能重新占座。
  for (const player of room.value.players) {
    if (!player.isBot) player.connected = false
  }
  try {
    peer?.destroy()
  } catch {
    // 旧 Peer 已经坏掉时 destroy 也可能抛错。
  }
  peer = null
  peerStatus.value = 'starting'
  peerMessage.value = ''
  startHost()
}

function clearAutoStart() {
  if (autoStartTimer !== null) {
    window.clearTimeout(autoStartTimer)
    autoStartTimer = null
  }
}

function scheduleAutoStart() {
  if (disposed || autoStartTimer !== null) return
  if (!allConnected.value || room.value.phase !== 'lobby') return
  autoStartTimer = window.setTimeout(() => {
    autoStartTimer = null
    if (disposed || !allConnected.value || room.value.phase !== 'lobby') return
    beginGame()
  }, 700)
}

function beginGame() {
  clearAutoStart()
  if (!allConnected.value) return
  const dealt = startGame(room.value)
  if (!dealt) return
  roles.value = dealt
  broadcast()
}

function finishDiscussion() {
  if (botTimer !== null) {
    window.clearTimeout(botTimer)
    botTimer = null
  }
  if (continueAfterDiscussion(room.value) === null) broadcast()
}

function playAgain() {
  const dealt = startGame(room.value)
  if (!dealt) return
  roles.value = dealt
  broadcast()
}

function tickPhaseClock() {
  nowMs.value = Date.now()
  if (peerStatus.value === 'starting' && peerAttemptAt > 0) {
    connectingSeconds.value = Math.max(0, Math.floor((nowMs.value - peerAttemptAt) / 1000))
  }
  if (disposed || roles.value.length === 0 || room.value.phaseEndsAt === null) return
  if (nowMs.value >= room.value.phaseEndsAt) {
    if (timeoutAdvance(room.value, roles.value)) broadcast()
    else room.value.phaseEndsAt = null
  }
}

onMounted(() => {
  startHost()
  clockTimer = window.setInterval(tickPhaseClock, 250)
})
onBeforeUnmount(() => {
  disposed = true
  clearPeerWatchdog()
  clearPeerRetry()
  clearAutoStart()
  if (botTimer !== null) {
    window.clearTimeout(botTimer)
    botTimer = null
  }
  if (clockTimer !== null) {
    window.clearInterval(clockTimer)
    clockTimer = null
  }
  for (const conn of connections.values()) conn.close()
  connections.clear()
  peer?.destroy()
  peer = null
})
</script>

<template>
  <div class="ag-page ag-room-page">
    <AvalonTopBar label="ROOM SCREEN" />

    <main class="container ag-room">
      <section v-if="peerStatus === 'starting'" class="ag-center-card">
        <p class="ag-spinner">◌</p>
        <p class="section-index">CONNECTING THE ROUND TABLE</p>
        <h1>正在点亮圆桌…</h1>
        <p v-if="connectingSeconds < SLOW_CONNECT_SECONDS">正在建立房间大屏，请稍等。</p>
        <template v-else>
          <p>还是连不上房间服务（已等 {{ connectingSeconds }} 秒）。可以继续等待，或者点下面的按钮重试一次。</p>
          <button class="btn btn-primary" type="button" @click="restartHost">重新连接 <span>→</span></button>
        </template>
      </section>

      <section v-else-if="peerStatus === 'error'" class="ag-center-card ag-error-card">
        <p class="section-index">ROOM OFFLINE</p>
        <h1>房间没能启动</h1>
        <p>{{ peerMessage }}</p>
        <p class="ag-retry-note">系统会每隔几秒自动重连，也可以点下面的按钮马上重试。</p>
        <p class="ag-error-actions">
          <button class="btn btn-primary" type="button" @click="restartHost">重试一次 <span>→</span></button>
          <a class="btn" href="#/avalon/play">返回重新创建</a>
        </p>
      </section>

      <template v-else>
        <header class="ag-room-head">
          <div>
            <p class="section-index">LIVE TABLE / 在线牌桌</p>
            <div class="ag-room-code">{{ connectedCount }}<span> / {{ room.count }} 已入座</span></div>
          </div>
          <div class="ag-room-status">
            <span class="ag-phase-chip">{{ PHASE_LABEL[room.phase] }}</span>
            <span v-if="secondsLeft !== null" class="ag-phase-timer" :class="{ 'ag-timer-low': secondsLeft <= 10 }">⏱ {{ secondsLeft }}s</span>
            <p>{{ phaseDescription(clientState) }}</p>
            <small>大屏只显示公开信息 · 身份只在每位玩家的手机上</small>
            <small v-if="botCount > 0">人机对局 · 1 名真人 + {{ botCount }} 个机器人</small>
          </div>
        </header>

        <nav class="ag-rounds" aria-label="五次任务进度">
          <div
            v-for="card in roundCards"
            :key="card.round"
            class="ag-round-card"
            :class="{
              done: !!card.record,
              active: card.round === room.round && ['speech', 'team', 'vote', 'discussion', 'mission'].includes(room.phase),
              success: card.record?.success,
              fail: card.record && !card.record.success,
            }"
          >
            <span>0{{ card.round }}</span>
            <strong>{{ card.record ? (card.record.success ? '成功' : '失败') : '—' }}</strong>
            <small>{{ card.size }} 人</small>
          </div>
        </nav>

        <details v-if="room.phase !== 'lobby'" class="ag-event-log">
          <summary>📜 对局记录 · 已进行 {{ clientState.proposalHistory.length }} 次提案</summary>
          <div class="ag-event-list">
            <p v-for="proposal in clientState.proposalHistory" :key="proposal.id">
              <span>第 {{ proposal.id }} 次提案 · 第 {{ proposal.round }} 次任务</span>
              <strong :class="proposal.passed ? 'ok' : 'no'">{{ proposal.passed ? '通过' : '否决' }}</strong>
              <small>队长 {{ seatLabel(proposal.leader) }} · 队伍 {{ seatNames(proposal.team) }} · 赞成 {{ proposal.yesCount }} · 反对 {{ proposal.noCount }}</small>
            </p>
            <p v-for="record in room.missionHistory" :key="`mission-${record.round}`">
              <span>第 {{ record.round }} 次任务</span>
              <strong :class="record.success ? 'ok' : 'no'">{{ record.success ? '成功' : '失败' }}</strong>
              <small>成功牌 {{ record.team.length - record.fails }} · 失败牌 {{ record.fails }} / 阈值 {{ record.threshold }}</small>
            </p>
            <p v-if="!clientState.proposalHistory.length" class="ag-event-empty">尚无提案记录</p>
          </div>
        </details>

        <section v-if="room.phase === 'lobby'" class="ag-lobby">
          <div class="ag-section-copy">
            <p class="ag-mini-index">01 / LOBBY</p>
            <h1>不用扫码，点一下就能入座</h1>
            <p>
              所有人打开同一个阿瓦隆页面，点「点击入座」。系统会自动识别空位、分配座位，并实时显示已入座人数；
              <strong>人齐就自动发牌，身份只会出现在各自的手机上</strong>。
            </p>
          </div>

          <div class="ag-invite-layout">
            <article class="ag-invite-card ag-direct-card">
              <p class="ag-invite-label">NO SCAN · 直接入座</p>
              <div class="ag-direct-count"><strong>{{ connectedCount }}</strong><span>/ {{ room.count }} 已入座</span></div>
              <p v-if="remainingCount > 0" class="ag-invite-hint">还差 {{ remainingCount }} 人 · 人齐自动发牌</p>
              <p v-else class="ag-invite-hint">人齐了，马上自动发牌</p>
            </article>

            <div class="ag-invite-side">
              <div class="ag-invite-head">
                <strong>已入座 {{ connectedCount }} / {{ room.count }}</strong>
                <span>自动识别人数 · 人齐自动开始</span>
              </div>
              <div class="ag-invite-roster">
                <article
                  v-for="(player, seat) in room.players"
                  :key="seat"
                  class="ag-roster-card"
                  :class="{ joined: player.connected, bot: player.isBot }"
                >
                  <span class="ag-roster-no">{{ seatLabel(seat) }}</span>
                  <span class="ag-roster-avatar">{{ player.avatar }}</span>
                  <div>
                    <strong>{{ player.name }}</strong>
                    <small>{{ player.isBot ? '人机玩家 · 已入座' : player.connected ? '手机已连接 · 已入座' : '空位 · 等一位玩家点击入座' }}</small>
                  </div>
                  <b class="ag-roster-badge">{{ player.isBot ? '人机' : player.connected ? '已入座' : '空位' }}</b>
                </article>
              </div>

              <div class="ag-lobby-actions">
                <p v-if="remainingCount > 0">还差 <strong>{{ remainingCount }}</strong> 人 · 人齐自动开始</p>
                <p v-else>人齐了，自动发牌中…</p>
                <span class="ag-auto-badge">AUTO START</span>
              </div>
            </div>
          </div>

          <p class="ag-fineprint">
            基础局 · {{ room.count }} 人 · 人齐后自动发牌，每位玩家的手机会出现一张只有自己看得见的身份牌。
          </p>
        </section>

        <section v-else-if="room.phase === 'reveal'" class="ag-stage ag-reveal-stage">
          <p class="ag-mini-index">ROUND {{ room.round }} / 5 · REVEAL</p>
          <h1>身份已发，请低头看自己的手机</h1>
          <p class="ag-stage-lead">
            大屏不会显示任何人的身份。每位玩家在手机上查看并记住自己的身份，然后点击“我已记住身份”。
          </p>
          <div class="ag-wait-grid">
            <div v-for="(player, seat) in room.players" :key="seat" class="ag-wait-card" :class="{ checked: player.ready }">
              <span>{{ player.avatar }}</span>
              <div>
                <strong>{{ seatLabel(seat) }} · {{ player.name }}</strong>
                <small>{{ player.ready ? '✓ 已记住身份' : '… 查看身份中' }}</small>
              </div>
            </div>
          </div>
          <p class="ag-progress-text">已确认 <strong>{{ readyCount }} / {{ room.count }}</strong></p>
        </section>

        <section v-else-if="room.phase === 'speech'" class="ag-stage ag-speech-stage">
          <p class="ag-mini-index">ROUND {{ room.round }} / 5 · ROUND-TABLE SPEECH</p>
          <h1>轮流发言，听听每个人的判断</h1>
          <p class="ag-stage-lead">按座位顺序发言，每人一次；手机上的发言会同步到这里，交棒后轮到下一位。</p>
          <div v-if="clientState.speechSeat !== null" class="ag-speaker-now">
            <small>SPEAKING NOW / 现在轮到</small>
            <strong>{{ seatLabel(clientState.speechSeat) }} · {{ playerName(clientState.speechSeat) }}</strong>
            <span>第 {{ clientState.speechPosition }} / {{ room.count }} 位</span>
            <b>⏱ {{ secondsLeft ?? '—' }}s</b>
          </div>
          <div class="ag-chat-panel">
            <p class="ag-chat-title">💬 本轮发言</p>
            <div class="ag-chat-feed">
              <p v-for="message in roundChat" :key="message.id">
                <b>{{ seatLabel(message.seat) }} · {{ playerName(message.seat) }}</b>
                <span>{{ message.text }}</span>
              </p>
              <p v-if="!roundChat.length" class="ag-chat-empty">还没有人发言，等第一位玩家开口。</p>
            </div>
          </div>
        </section>

        <section v-else-if="room.phase === 'team'" class="ag-stage">
          <p class="ag-mini-index">ROUND {{ room.round }} / 5 · TEAM BUILDING</p>
          <h1>第 {{ room.round }} 次任务 · 正在组队</h1>
          <p class="ag-stage-lead">
            <strong>{{ playerName(room.leader) }}</strong> 是这一轮的队长。请在手机上选出
            <strong>{{ missionSizeNow }}</strong> 名队员。
          </p>
          <div class="ag-leader-callout">
            <span>👑</span>
            <div>
              <small>CURRENT LEADER / 当前队长</small>
              <strong>{{ playerName(room.leader) }}</strong>
            </div>
            <p>等待队长在手机上完成组队…</p>
          </div>
          <div v-if="room.rejectCount > 0" class="ag-warn-strip">
            连续否决 {{ room.rejectCount }} / 4
            <template v-if="room.rejectCount >= 4"> · 第 5 次提案：队长直接派队，无需投票</template>
          </div>
          <div v-if="clientState.voteResult && !clientState.voteResult.passed" class="ag-result-banner failed">
            上一票被否决：赞成 {{ clientState.voteResult.yesCount }} · 反对 {{ clientState.voteResult.noCount }}，队长已顺延。
          </div>
          <div v-if="latestMission" class="ag-result-banner" :class="latestMission.success ? 'good' : 'failed'">
            第 {{ latestMission.round }} 次任务{{ latestMission.success ? '成功' : '失败' }} ·
            成功牌 {{ latestMission.team.length - latestMission.fails }} · 失败牌 {{ latestMission.fails }} / 阈值 {{ latestMission.threshold }}
          </div>
        </section>

        <section v-else-if="room.phase === 'vote'" class="ag-stage">
          <p class="ag-mini-index">ROUND {{ room.round }} / 5 · TEAM VOTE</p>
          <h1>队伍已提名，请全员投票</h1>
          <p class="ag-stage-lead">
            队长 <strong>{{ playerName(room.leader) }}</strong> 提名了第 {{ room.round }} 次任务的队伍：
          </p>
          <div class="ag-team-strip">
            <span v-for="seat in room.team" :key="seat">{{ room.players[seat].avatar }} {{ seatLabel(seat) }} · {{ playerName(seat) }}</span>
          </div>
          <div class="ag-vote-counter">
            <strong>{{ clientState.voteCount }} / {{ room.count }}</strong>
            <span>已投票</span>
          </div>
          <p class="ag-stage-lead">赞成票需超过半数（至少 {{ votesNeeded }} 票）才能通过。请玩家在手机上投出“赞成”或“反对”。<strong>本局自定义规则：平民只能投赞成，奥伯伦只能投反对。</strong></p>
          <p class="ag-fineprint">对局中只公布合计票数，不公开每个人投了什么；终局后可在投票表查看。</p>
          <div v-if="clientState.voteResult && clientState.voteResult.passed" class="ag-result-banner good">
            投票通过：赞成 {{ clientState.voteResult.yesCount }} · 反对 {{ clientState.voteResult.noCount }}
          </div>
        </section>

        <section v-else-if="room.phase === 'discussion'" class="ag-stage ag-discussion-stage">
          <p class="ag-mini-index">ROUND {{ room.round }} / 5 · VOTE REVEAL &amp; DISCUSSION</p>
          <h1>投票结果已揭晓</h1>
          <p class="ag-stage-lead">
            <template v-if="clientState.voteResult?.passed">提案通过。先别急着开始任务——请根据公布的票数先讨论一轮。</template>
            <template v-else>提案被否决。先别急着换队长——请根据公布的票数先讨论一轮。</template>
          </p>
          <div class="ag-vote-tally" :class="clientState.voteResult?.passed ? 'good' : 'failed'">
            <span class="ag-vote-verdict">{{ clientState.voteResult?.passed ? '通过' : '否决' }}</span>
            <strong>赞成 {{ clientState.voteResult?.yesCount ?? 0 }} 票</strong>
            <span>反对 {{ clientState.voteResult?.noCount ?? 0 }} 票</span>
            <small>过半数通过 · 至少需要 {{ votesNeeded }} 票</small>
          </div>
          <p class="ag-vote-private">🔒 对局中只公开合计票数 · 终局后可查投票表</p>

          <div class="ag-chat-panel ag-discussion-chat">
            <p class="ag-chat-title">💬 讨论发言 <span>剩 {{ secondsLeft ?? '—' }} 秒</span></p>
            <div class="ag-chat-feed">
              <p v-for="message in roundChat" :key="message.id">
                <b>{{ seatLabel(message.seat) }} · {{ playerName(message.seat) }}</b>
                <span>{{ message.text }}</span>
              </p>
              <p v-if="!roundChat.length" class="ag-chat-empty">还没有讨论发言，请玩家在手机上聊聊这轮票型。</p>
            </div>
          </div>

          <div class="ag-discussion-block">
            <p class="ag-mini-index">DISCUSSION · 讨论阶段</p>
            <h2>现在，轮到你发言</h2>
            <p>投票总数已经公布。请结合票型，说说你觉得哪里可疑、下一轮该怎么组队；大家讨论结束后，再由大屏继续。</p>
            <button class="btn btn-primary ag-discussion-continue" type="button" @click="finishDiscussion">
              {{ clientState.voteResult?.passed ? '讨论结束 · 开始任务 →' : '讨论结束 · 下一位队长组队 →' }}
            </button>
          </div>
        </section>

        <section v-else-if="room.phase === 'mission'" class="ag-stage">
          <p class="ag-mini-index">ROUND {{ room.round }} / 5 · MISSION</p>
          <h1>第 {{ room.round }} 次任务，正在进行</h1>
          <div v-if="clientState.voteResult" class="ag-result-banner good">
            队伍已获批 · 赞成 {{ clientState.voteResult.yesCount }} · 反对 {{ clientState.voteResult.noCount }}
          </div>
          <div class="ag-team-strip">
            <span v-for="seat in room.team" :key="seat">{{ room.players[seat].avatar }} {{ seatLabel(seat) }} · {{ playerName(seat) }}</span>
          </div>
          <div class="ag-vote-counter">
            <strong>{{ clientState.missionSubmittedCount }} / {{ room.team.length }}</strong>
            <span>任务牌已提交</span>
          </div>
          <p class="ag-stage-lead">
            任务队员正在手机上任选“成功”或“失败”。所有人提交后结果自动揭晓。
          </p>
          <p class="ag-fineprint">本轮任务需要 <strong>{{ getPlayerRow(room.count).doubleRound === room.round ? 2 : 1 }}</strong> 张失败牌才会失败。任务牌内容在本轮结束前对所有人保密。</p>
        </section>

        <section v-else-if="room.phase === 'assassination'" class="ag-stage ag-assassin-stage">
          <p class="ag-mini-index">FINAL ACT · ASSASSINATION</p>
          <h1>三次任务成功——但游戏还没结束</h1>
          <p class="ag-stage-lead">
            梅林还藏在好人中间。请邪恶阵营的玩家在手机上指认梅林；猜中，坏人立刻翻盘。
          </p>
          <div class="ag-leader-callout">
            <span>🗡️</span>
            <div>
              <small>ASSASSIN'S CHOICE / 最后的刺杀</small>
              <strong>等待邪恶阵营在手机上指认…</strong>
            </div>
          </div>
          <div v-if="latestMission" class="ag-result-banner" :class="latestMission.success ? 'good' : 'failed'">
            第 {{ latestMission.round }} 次任务{{ latestMission.success ? '成功' : '失败' }}
          </div>
        </section>

        <section v-else-if="room.phase === 'ended'" class="ag-stage ag-ending" :class="room.winner === 'good' ? 'win-good' : 'win-evil'">
          <p class="ag-mini-index">GAME OVER · 本局结束</p>
          <h1>{{ room.winner === 'good' ? '好人阵营获胜' : '坏人阵营获胜' }}</h1>
          <p v-if="room.assassinHit === true" class="ag-stage-lead">
            最后的刺杀：{{ playerName(room.assassinTarget ?? 0) }} 正是梅林。刺客得手，坏人翻盘。
          </p>
          <p v-else-if="room.assassinHit === false" class="ag-stage-lead">
            最后的刺杀：{{ playerName(room.assassinTarget ?? 0) }} 不是梅林。梅林活了下来，好人获胜。
          </p>
          <p v-else class="ag-stage-lead">三次任务失败，坏人用破坏改写了圆桌的命运。</p>

          <p class="ag-end-stats">
            本局共 <strong>{{ endStats.proposals }}</strong> 次提案（通过 {{ endStats.adopted }} 次）· 讨论发言
            <strong>{{ endStats.chats }}</strong> 条 · 任务 <strong>{{ endStats.success }}</strong> 成功 /
            <strong>{{ endStats.failed }}</strong> 失败
          </p>

          <div class="ag-reveal-grid">
            <article v-for="reveal in revealedRoles" :key="reveal.seat" class="ag-reveal-card" :class="reveal.camp">
              <img class="ag-reveal-portrait" :src="ROLE_ART[reveal.roleId]" alt="" />
              <span>{{ room.players[reveal.seat]?.avatar }}</span>
              <div>
                <small>SEAT {{ seatLabel(reveal.seat) }} · {{ room.players[reveal.seat]?.name }}</small>
                <strong>{{ reveal.name }}</strong>
              </div>
            </article>
          </div>

          <div class="ag-history-list">
            <h2>本局记录</h2>
            <p v-for="record in room.missionHistory" :key="record.round">
              <span>第 {{ record.round }} 次任务</span>
              <strong>{{ record.success ? '成功' : '失败' }}</strong>
              <small>成功牌 {{ record.team.length - record.fails }} · 失败牌 {{ record.fails }} / 阈值 {{ record.threshold }} · 队伍：{{ seatNames(record.team) }}</small>
            </p>
          </div>

          <div class="ag-vote-table-wrap">
            <h2>投票表 · 终局复盘</h2>
            <p class="ag-vote-table-note">对局中只公布合计票数；现在可以回看每个人每一次的投票。</p>
            <table class="ag-vote-table">
              <thead>
                <tr>
                  <th>玩家</th>
                  <th v-for="proposal in clientState.fullVoteTable ?? []" :key="proposal.id">
                    提案 {{ proposal.id }} · {{ proposal.passed ? '通过' : '否决' }}
                    <small>第 {{ proposal.round }} 次任务 · 队长 {{ seatLabel(proposal.leader) }}<br />队伍：{{ seatNames(proposal.team) }}</small>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="player in room.players" :key="player.seat">
                  <td>
                    {{ seatLabel(player.seat) }} · {{ player.name }}
                    <small>{{ revealFor(player.seat)?.name }} · {{ revealFor(player.seat)?.camp === 'evil' ? '邪恶阵营' : '好人阵营' }}</small>
                  </td>
                  <td v-for="proposal in clientState.fullVoteTable ?? []" :key="proposal.id">
                    {{ proposal.leader === player.seat ? '队长 · ' : '' }}{{ proposal.yes.includes(player.seat) ? '赞成' : proposal.no.includes(player.seat) ? '反对' : '—' }}{{ proposal.team.includes(player.seat) ? '（队员）' : '' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="ag-end-actions">
            <button class="btn btn-primary" type="button" :disabled="!allConnected" @click="playAgain">
              同座再来一局 <span>→</span>
            </button>
            <a class="btn btn-ghost" href="#/avalon/play">重新开一个房间</a>
          </div>
        </section>
      </template>
    </main>
  </div>
</template>
