<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Peer from 'peerjs'
import type { DataConnection } from 'peerjs'
import AvalonTopBar from '../components/AvalonTopBar.vue'
import {
  AVALON_CORE_RULES,
  AVALON_PHASE_GUIDE,
  AVALON_RULE_VERSION,
  AVALON_STEPS,
  PLAYER_ROWS,
  PHASE_SECONDS,
  SPEECH_TOTAL_SECONDS,
  avalonConfigSummary,
  getPlayerRow,
  hostPeerId,
  inviteLink,
  phaseSecondsFor,
  phaseStepIndex,
  speechSecondsFor,
  type MissionChoice,
  type PlayerView,
} from '../avalon/engine'
import { isHostMessage, type ClientAction } from '../avalon/protocol'
import { ROLE_ART } from '../avalon/roleArt'

const props = defineProps<{ roomCode: string; embeddedHost?: boolean; autoSeat?: boolean }>()
const emit = defineEmits<{ (event: 'exit'): void }>()

const view = ref<PlayerView | null>(null)
const connectionState = ref<'connecting' | 'connected' | 'reconnecting' | 'waiting' | 'error'>('connecting')
const connectionMessage = ref('正在寻找牌桌…')
const notice = ref('')
const seating = ref(false)
const seatRequested = ref(false)
const yourName = ref('')
const selectedTeam = ref<number[]>([])
const selectedTarget = ref<number | null>(null)
const pendingMissionChoice = ref<MissionChoice | null>(null)
const missionConfirming = ref(false)
const speechDraft = ref('')
const chatDraft = ref('')
const chatFeedRef = ref<HTMLElement | null>(null)
const sentFlash = ref<'' | 'speech' | 'chat'>('')
const MAX_CHAT_LENGTH = 200
type NoteMark = '' | 'good' | 'evil' | 'suspect' | 'cleared'
interface SeatNote { mark: NoteMark; memo: string }
const NOTE_OPTIONS: ReadonlyArray<{ value: Exclude<NoteMark, ''>; label: string }> = [
  { value: 'good', label: '好人' },
  { value: 'evil', label: '坏人' },
  { value: 'suspect', label: '可疑' },
  { value: 'cleared', label: '已排除' },
]
const MAX_NOTE_LENGTH = 80
const notesOpen = ref(false)
const notes = ref<Record<string, SeatNote>>({})
const nowMs = ref(Date.now())
const identityHeld = ref(false)
const identityViewed = ref(false)
const inviteCopied = ref(false)
let clockTimer: number | null = null
let sentFlashTimer: number | null = null
let inviteCopiedTimer: number | null = null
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
const timerAnnouncement = computed(() => {
  if (secondsLeft.value === 30) return '还剩 30 秒'
  if (secondsLeft.value === 10) return '最后 10 秒'
  return ''
})
const timerPercent = computed(() => {
  if (!client.value || secondsLeft.value === null) return 0
  const total = phaseSecondsFor(client.value.phase, client.value.count) || 1
  return Math.min(100, Math.max(0, Math.round((secondsLeft.value / total) * 100)))
})
const inviteUrl = computed(() => inviteLink(props.roomCode))
const stepIndex = computed(() => phaseStepIndex(client.value?.phase ?? 'lobby'))
const turnPrompt = computed(() => {
  const state = client.value
  if (!state) return ''
  if (state.phase === 'reveal') return '按住看你的身份'
  if (state.phase === 'speech') return state.speechSeat === mySeat.value ? '轮到你发言' : `听 ${seatName(state.speechSeat ?? 0)} 发言`
  if (state.phase === 'team') return isLeader.value ? '选队长要提名的人' : '等待队长组队'
  if (state.phase === 'vote') return view.value?.yourVote === null ? '投出你的一票' : '已投票，等其他人'
  if (state.phase === 'discussion') return '说说你的判断'
  if (state.phase === 'mission') return isMissionMember.value && view.value?.yourMissionChoice === null ? '选出你的任务牌' : '等待任务结果'
  if (state.phase === 'assassination') return view.value?.role?.id === 'assassin' ? '指认梅林' : '等待刺客指认'
  if (state.phase === 'ended') return '查看本局结果'
  return ''
})
const roundChat = computed(() => {
  const state = client.value
  if (!state) return []
  return state.chatLog.filter((message) => message.round === state.round).slice(-15)
})
const speechCount = computed(() => speechDraft.value.length)
const chatCount = computed(() => chatDraft.value.length)
const speechSeconds = computed(() => speechSecondsFor(client.value?.count ?? 5))
const missionSuccessCount = computed(() => client.value?.missionHistory.filter((item) => item.success).length ?? 0)
const missionFailedCount = computed(() => client.value?.missionHistory.filter((item) => !item.success).length ?? 0)
const rejectedCount = computed(() => client.value?.proposalHistory.filter((item) => !item.passed).length ?? 0)
const notesStorageKey = computed(() => `lbclub-avalon-notes:${props.roomCode.trim().toUpperCase()}`)
const notedSeats = computed(() => Object.values(notes.value).filter((note) => note.mark || note.memo.trim()).length)
const orderedPlayers = computed(() => {
  if (!client.value) return []
  return client.value.players
    .map((player, seat) => ({ player, seat }))
    .sort((a, b) => Number(b.seat === mySeat.value) - Number(a.seat === mySeat.value))
})
const orderedTeam = computed(() =>
  [...(client.value?.team ?? [])].sort((a, b) => Number(b === mySeat.value) - Number(a === mySeat.value)),
)
const orderedRoundChat = computed(() =>
  [...roundChat.value].sort((a, b) => Number(b.seat === mySeat.value) - Number(a.seat === mySeat.value)),
)

async function copyInvite() {
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(inviteUrl.value)
    else window.prompt('复制这个邀请链接发给朋友：', inviteUrl.value)
  } catch {
    window.prompt('复制这个邀请链接发给朋友：', inviteUrl.value)
  }
  inviteCopied.value = true
  if (inviteCopiedTimer !== null) window.clearTimeout(inviteCopiedTimer)
  inviteCopiedTimer = window.setTimeout(() => {
    inviteCopied.value = false
    inviteCopiedTimer = null
  }, 1800)
}

const connectionText = computed(() => {
  if (connectionState.value === 'connected') return '已连接牌桌'
  if (connectionState.value === 'waiting') return '等待牌桌开张'
  if (connectionState.value === 'error') return '连接失败'
  if (connectionState.value === 'reconnecting') return '重新连接中…'
  return '正在入座…'
})

function holdIdentity() {
  if (client.value?.phase === 'lobby' || client.value?.phase === 'ended') return
  identityHeld.value = true
  identityViewed.value = true
  nextTick(() => {
    document.querySelector('.ag-role-reveal')?.scrollIntoView({ block: 'start' })
  })
}

function releaseIdentity() {
  identityHeld.value = false
}

function hideIdentityOnHidden() {
  if (document.hidden) identityHeld.value = false
}

function seatLabel(seat: number): string {
  return String(seat + 1).padStart(2, '0')
}

function seatName(seat: number): string {
  return client.value?.players[seat]?.name ?? `座位 ${seat + 1}`
}

function noteFor(seat: number): SeatNote {
  return notes.value[String(seat)] ?? { mark: '', memo: '' }
}

function saveNotes() {
  try {
    const filled = Object.fromEntries(Object.entries(notes.value).filter(([, note]) => note.mark || note.memo.trim()))
    if (Object.keys(filled).length) window.localStorage.setItem(notesStorageKey.value, JSON.stringify(filled))
    else window.localStorage.removeItem(notesStorageKey.value)
  } catch {
    // Private mode can refuse storage; notes still work for this tab.
  }
}

function loadNotes() {
  try {
    const raw = window.localStorage.getItem(notesStorageKey.value)
    if (!raw) {
      notes.value = {}
      return
    }
    const parsed: unknown = JSON.parse(raw)
    const clean: Record<string, SeatNote> = {}
    if (parsed && typeof parsed === 'object') {
      for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (!value || typeof value !== 'object') continue
        const record = value as Record<string, unknown>
        const validMark = NOTE_OPTIONS.some((option) => option.value === record.mark)
        const mark = validMark ? (record.mark as NoteMark) : ''
        const memo = typeof record.memo === 'string' ? record.memo.slice(0, MAX_NOTE_LENGTH) : ''
        if (mark || memo) clean[key] = { mark, memo }
      }
    }
    notes.value = clean
  } catch {
    notes.value = {}
  }
}

function setNoteMark(seat: number, mark: Exclude<NoteMark, ''>) {
  const current = noteFor(seat)
  notes.value = { ...notes.value, [String(seat)]: { ...current, mark: current.mark === mark ? '' : mark } }
  saveNotes()
}

function setNoteMemo(seat: number, value: string) {
  const current = noteFor(seat)
  notes.value = { ...notes.value, [String(seat)]: { ...current, memo: value.slice(0, MAX_NOTE_LENGTH) } }
  saveNotes()
}

function onNoteMemoInput(seat: number, event: Event) {
  setNoteMemo(seat, (event.target as HTMLInputElement | null)?.value ?? '')
}

function clearNotes() {
  notes.value = {}
  try {
    window.localStorage.removeItem(notesStorageKey.value)
  } catch {
    // Nothing else to clear when storage is unavailable.
  }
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
  if (!view.value) connectionMessage.value = props.roomCode === 'LOBBY' ? '还没有收到邀请。请让开桌的人把邀请链接发给你，也可以点下面「我来开一桌」。' : '正在寻找牌桌，请保持这个页面打开…'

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
      if (view.value || seatRequested.value || props.autoSeat) sendJoin()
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
      connectionMessage.value = props.roomCode === 'LOBBY' ? '还没有收到邀请。请让开桌的人把邀请链接发给你，也可以点下面「我来开一桌」。' : '还没找到开着的牌桌。请确认开桌的页面还开着，正在自动重试…'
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

function selectMissionChoice(choice: MissionChoice) {
  if (!missionConfirming.value) pendingMissionChoice.value = choice
}

function confirmMission() {
  if (!pendingMissionChoice.value || missionConfirming.value) return
  missionConfirming.value = true
  sendAction({ type: 'mission', choice: pendingMissionChoice.value })
}

function submitAssassination() {
  if (selectedTarget.value === null) return
  sendAction({ type: 'assassinate', target: selectedTarget.value })
}

function flashSent(kind: 'speech' | 'chat') {
  sentFlash.value = kind
  if (sentFlashTimer !== null) window.clearTimeout(sentFlashTimer)
  sentFlashTimer = window.setTimeout(() => {
    sentFlash.value = ''
    sentFlashTimer = null
  }, 1000)
}

function handleComposerEnter(event: KeyboardEvent, submit: () => void) {
  if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return
  if (event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  submit()
}

function onSpeechKeydown(event: KeyboardEvent) {
  handleComposerEnter(event, submitSpeech)
}

function onChatKeydown(event: KeyboardEvent) {
  handleComposerEnter(event, sendChatMessage)
}

function submitSpeech() {
  const text = speechDraft.value.trim()
  if (!text || speechCount.value > MAX_CHAT_LENGTH) return
  sendAction({ type: 'chat', text })
  speechDraft.value = ''
  flashSent('speech')
}

function skipSpeech() {
  sendAction({ type: 'passSpeech' })
}

function sendChatMessage() {
  const text = chatDraft.value.trim()
  if (!text || chatCount.value > MAX_CHAT_LENGTH) return
  sendAction({ type: 'chat', text })
  chatDraft.value = ''
  flashSent('chat')
}

function scrollChatToBottom() {
  const feed = chatFeedRef.value
  if (!feed) return
  feed.scrollTop = feed.scrollHeight
}

watch(
  () => (client.value ? `${client.value.phase}|${client.value.round}|${client.value.leader}` : ''),
  () => {
    selectedTeam.value = []
    selectedTarget.value = null
    pendingMissionChoice.value = null
    missionConfirming.value = false
    speechDraft.value = ''
    chatDraft.value = ''
    identityHeld.value = false
    if (client.value?.phase === 'reveal' && identityViewed.value) identityViewed.value = false
  },
)

watch([roundChat, () => client.value?.phase], async () => {
  await nextTick()
  scrollChatToBottom()
})

watch(notesStorageKey, () => {
  notesOpen.value = false
  loadNotes()
})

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
  loadNotes()
  ensureClientId()
  connect()
  window.addEventListener('pointerup', releaseIdentity)
  window.addEventListener('pointercancel', releaseIdentity)
  window.addEventListener('keyup', releaseIdentity)
  window.addEventListener('blur', releaseIdentity)
  document.addEventListener('visibilitychange', hideIdentityOnHidden)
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
  window.removeEventListener('pointerup', releaseIdentity)
  window.removeEventListener('pointercancel', releaseIdentity)
  window.removeEventListener('keyup', releaseIdentity)
  window.removeEventListener('blur', releaseIdentity)
  document.removeEventListener('visibilitychange', hideIdentityOnHidden)
  if (stallTimer !== null) window.clearInterval(stallTimer)
  if (retryTimer !== null) window.clearTimeout(retryTimer)
  if (clockTimer !== null) window.clearInterval(clockTimer)
  if (sentFlashTimer !== null) window.clearTimeout(sentFlashTimer)
  if (inviteCopiedTimer !== null) window.clearTimeout(inviteCopiedTimer)
  conn?.close()
  peer?.destroy()
  peer = null
})
</script>

<template>
  <div class="ag-page ag-seat-page">
    <AvalonTopBar label="我的座位" />

    <main class="container ag-seat-main">
      <nav class="ag-breadcrumb" aria-label="面包屑">
        <a href="#/avalon">阿瓦隆</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{{ client && client.phase !== 'ended' ? `座位 · 第 ${client.round} 轮` : '我的座位' }}</span>
      </nav>
      <div v-if="props.embeddedHost" class="ag-phone-host-bar">
        <span>手机开桌</span>
        <button class="ag-small-btn" type="button" @click="emit('exit')">查看公共牌桌</button>
      </div>
      <section v-if="props.embeddedHost && (!client || client.phase === 'lobby')" class="ag-phone-invite">
        <code>{{ inviteUrl }}</code>
        <button class="ag-small-btn" type="button" @click="copyInvite">{{ inviteCopied ? '已复制 ✓' : '复制链接' }}</button>
      </section>

      <header class="ag-seat-head">
        <div>
          <span class="ag-seat-pill">{{ mySeat >= 0 ? '座位 ' + seatLabel(mySeat) : connectionState === 'connected' ? '等待点击入座' : '正在寻找牌桌' }}</span>
          <p>在线牌桌 · {{ connectionText }}</p>
        </div>
        <span class="ag-connection-dot" :class="connectionState"></span>
        <span
          v-if="secondsLeft !== null"
          class="ag-seat-timer"
          :class="{ 'ag-timer-low': secondsLeft <= 10 }"
          role="timer"
          :aria-label="'剩余 ' + secondsLeft + ' 秒'"
          :style="{ '--ag-timer-progress': timerPercent + '%' }"
        >{{ secondsLeft <= 10 ? '最后 10 秒 · ' : '' }}{{ secondsLeft }} 秒</span>
      </header>

      <div v-if="client" class="ag-note-entry">
        <button
          type="button"
          class="ag-note-toggle"
          :aria-expanded="notesOpen"
          aria-controls="ag-seat-notes-panel"
          @click="notesOpen = !notesOpen"
        >私人笔记<span v-if="notedSeats" class="ag-note-count-badge">已记 {{ notedSeats }} 座</span></button>
        <span class="ag-note-privacy">只存在这台手机 · 不上大屏</span>
      </div>

      <section v-if="client && notesOpen" id="ag-seat-notes-panel" class="ag-note-panel" aria-label="私人笔记（只在本机）">
        <div class="ag-note-head">
          <strong>私人笔记</strong>
          <span>只存在这台手机，不上大屏</span>
          <button type="button" class="ag-small-btn" :disabled="notedSeats === 0" @click="clearNotes">清空笔记（换局时）</button>
        </div>
        <p v-if="!notedSeats" class="ag-fineprint">标记座位，换局清空。</p>
        <div v-for="{ player, seat } in orderedPlayers" :key="`note-${seat}`" class="ag-note-row">
          <div class="ag-note-who">
            <strong>{{ seatLabel(seat) }} · {{ player.name }}</strong><em v-if="seat === mySeat" class="ag-me-tag">你</em>
          </div>
          <div class="ag-note-marks" role="group" :aria-label="seatLabel(seat) + ' 的私密标记'">
            <button
              v-for="option in NOTE_OPTIONS"
              :key="option.value"
              type="button"
              class="ag-note-mark"
              :class="{ picked: noteFor(seat).mark === option.value }"
              :aria-pressed="noteFor(seat).mark === option.value"
              @click="setNoteMark(seat, option.value)"
            >{{ option.label }}</button>
          </div>
          <div class="ag-note-memo">
            <input
              :value="noteFor(seat).memo"
              type="text"
              maxlength="80"
              :placeholder="seatLabel(seat) + ' 的备注（最多 80 字）'"
              :aria-label="seatLabel(seat) + ' 的私人备注'"
              @input="onNoteMemoInput(seat, $event)"
            />
            <span class="ag-note-memo-count">{{ noteFor(seat).memo.length }} / {{ MAX_NOTE_LENGTH }}</span>
          </div>
        </div>
      </section>

      <details v-if="client" class="ag-rule-card ag-seat-rule-card">
        <summary class="ag-rule-summary">? 规则</summary>
        <div class="ag-rule-body">
          <p class="ag-rule-now">
            <strong v-if="client.round > 0">第 {{ client.round }} 轮 · 本轮任务 {{ requiredTeam }} 人</strong>
            <strong v-else>等待第一轮</strong>
            <span>已成功 {{ missionSuccessCount }} · 已失败 {{ missionFailedCount }} · 累计否决 {{ rejectedCount }} · 连续否决 {{ client.rejectCount }}</span>
          </p>
          <p class="ag-rule-key"><strong>5次否决邪恶胜 · 7+ 第4轮双失败</strong></p>
          <p class="ag-rule-version">规则版本：{{ AVALON_RULE_VERSION }}</p>
          <ol class="ag-rule-core">
            <li v-for="rule in AVALON_CORE_RULES" :key="rule">{{ rule }}</li>
          </ol>
          <h3>5–10 人 · 5 轮任务人数表</h3>
          <div class="ag-rule-table-wrap">
            <table class="ag-rule-table">
              <thead>
                <tr><th>人数</th><th>第1轮</th><th>第2轮</th><th>第3轮</th><th>第4轮</th><th>第5轮</th></tr>
              </thead>
              <tbody>
                <tr v-for="row in PLAYER_ROWS" :key="row.players" :class="{ current: row.players === client.count }">
                  <th scope="row">{{ row.players }} 人<span v-if="row.doubleRound"> · 第{{ row.doubleRound }}轮双失败</span></th>
                  <td v-for="(size, index) in row.sizes" :key="index">{{ size }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <h3>阶段说明</h3>
          <ul class="ag-rule-phases">
            <li v-for="item in AVALON_PHASE_GUIDE" :key="item.phase"><strong>{{ item.title }}：</strong>{{ item.text }}</li>
          </ul>
        </div>
      </details>

      <p v-if="notice" class="ag-notice" role="status">{{ notice }}</p>
      <p class="ag-sr-only" role="status" aria-live="polite">{{ timerAnnouncement }}</p>
      <ol v-if="client && client.phase !== 'lobby' && client.phase !== 'ended'" class="ag-step-bar" aria-label="当前流程">
        <li
          v-for="(step, index) in AVALON_STEPS"
          :key="step"
          :class="{ current: index === stepIndex, done: index < stepIndex }"
          :aria-current="index === stepIndex ? 'step' : undefined"
        ><span>{{ index + 1 }}</span>{{ step }}</li>
      </ol>
      <p v-if="client && client.phase !== 'lobby' && client.phase !== 'ended'" class="ag-turn-now" role="status" aria-live="polite">现在该你：{{ turnPrompt }}</p>
      <p v-if="client && client.phase !== 'lobby' && client.phase !== 'ended'" class="ag-step-mission">第 {{ client.round }} 次任务 · 需要 {{ requiredTeam }} 人</p>

      <section v-if="!client" class="ag-center-card" aria-live="polite">
        <template v-if="connectionState === 'connected'">
          <p class="section-index">一键入座</p>
          <h1>点击入座</h1>
          <p>找到正在等待的牌桌了。点一下，系统会自动分配一个空位。</p>
          <button class="btn btn-primary ag-take-seat-btn" type="button" :disabled="seating" @click="takeSeat">
            {{ seating ? '正在入座…' : '点击入座 →' }}
          </button>
        </template>
        <template v-else>
          <p class="ag-spinner" aria-hidden="true">◌</p>
          <p class="section-index">正在连接牌桌</p>
          <h1>正在找牌桌…</h1>
          <p>{{ connectionMessage }}</p>
          <p class="ag-loading-elapsed">已等 {{ connectingSeconds }} 秒 · 请保持页面打开</p>
          <div class="ag-loading-skeleton" aria-hidden="true"><span></span><span></span><span></span></div>
          <p v-if="connectingSeconds >= SLOW_CONNECT_SECONDS">网络有点慢，正在自动重试。也可以点下面“马上重试”。</p>
          <button
            v-if="connectionState === 'error' || connectingSeconds >= SLOW_CONNECT_SECONDS"
            class="btn btn-primary"
            type="button"
            @click="connect"
          >
            {{ connectionState === 'error' ? '重新连接' : '马上重试' }}
          </button>
          <a class="btn btn-ghost ag-open-table-btn" href="#/avalon/play">没有牌桌？我来开一桌 →</a>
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
          <button
            v-if="!identityHeld"
            type="button"
            class="ag-identity-cover"
            @pointerdown.prevent="holdIdentity"
            @keydown.space.prevent="holdIdentity"
            @contextmenu.prevent
          >
            <span><small>YOUR ROLE · 你的身份（仅你可见）</small><strong>{{ identityViewed ? '按住再看身份' : '按住我，看你的身份' }}</strong></span>
            <em>按住不放 · 松手立即盖住</em>
          </button>
          <template v-else>
            <div class="ag-identity-head">
              <div class="ag-identity-portrait">
                <img :src="ROLE_ART[view.role.id]" alt="" aria-hidden="true" loading="lazy" decoding="async" width="42" height="42" />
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
          </template>
        </aside>

        <section v-if="client.phase === 'lobby'" class="ag-seat-section" aria-live="polite">
          <h1>你已入座，等其他人</h1>
          <p class="ag-stage-lead">
            你的座位是 <strong>{{ seatLabel(mySeat) }} 号</strong> · 已入座 <strong>{{ seatedCount }} / {{ client.count }}</strong> 人
          </p>
          <p class="ag-lobby-config"><strong>本桌配置：</strong>{{ avalonConfigSummary(client.count) }}</p>
          <p class="ag-role-config-summary ag-seat-role-config" data-testid="seat-role-config-summary"><strong>角色配置：</strong>{{ client.roleConfig?.summary ?? '标准配置' }}</p>
          <div class="ag-name-row">
            <label for="ag-seat-name">你的称呼</label>
            <div>
              <input id="ag-seat-name" v-model="yourName" maxlength="12" autocomplete="off" @keyup.enter="saveName" />
              <button type="button" class="ag-small-btn" @click="saveName">保存</button>
            </div>
          </div>
          <p class="ag-fineprint">别把手机递给别人看。</p>
        </section>

        <section v-else-if="client.phase === 'reveal' && view?.role" class="ag-seat-section ag-role-reveal" aria-live="polite">
          <p class="ag-mini-index">第 1 轮 · 你的秘密身份</p>
          <h1>只给你看</h1>
          <template v-if="identityHeld">
            <article class="ag-role-card" :class="view.role.camp">
              <div class="ag-role-portrait">
                <img :src="ROLE_ART[view.role.id]" :alt="view.role.name" loading="lazy" decoding="async" width="168" height="168" />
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
          </template>
          <p v-else class="ag-stage-lead">按住身份牌查看；松手就盖住。</p>
          <button v-if="identityViewed || myPlayer?.ready" class="btn btn-primary ag-ack-btn" type="button" :disabled="myPlayer?.ready || !identityViewed" @click="acknowledge">
            {{ myPlayer?.ready ? '✓ 已确认 · 等待其他玩家' : '我已记住，进入发言 →' }}
          </button>
          <p v-if="identityViewed || myPlayer?.ready" class="ag-warn-line">看完请收起手机，别让身边的人看到屏幕。</p>
        </section>

        <section v-else-if="client.phase === 'speech'" class="ag-seat-section ag-seat-speech" aria-live="polite">
          <p class="ag-mini-index">第 {{ client.round }} 轮 · 发言</p>
          <h1 v-if="client.speechSeat === mySeat">轮到你发言</h1>
          <h1 v-else>轮到 {{ seatName(client.speechSeat ?? client.leader) }} 发言</h1>
          <p class="ag-stage-lead">
            <template v-if="client.speechSeat === mySeat">说说你的判断，发送后交给下一位。</template>
            <template v-else>先听听，轮到你时再发言。</template>
          </p>
          <p class="ag-progress-text" :class="{ 'ag-timer-low': secondsLeft !== null && secondsLeft <= 10 }" aria-live="polite">发言顺序 {{ client.speechPosition }} / {{ client.count }} · 剩余 {{ secondsLeft ?? '—' }} 秒</p>
          <p class="ag-fineprint ag-speech-pace">发言节奏：{{ client.count }} 人自动分配，每人 {{ speechSeconds }} 秒 · 整轮预算 {{ SPEECH_TOTAL_SECONDS }} 秒 · 当前玩家可点「说完了」提前交棒</p>
          <div class="ag-chat-panel">
            <p class="ag-chat-title" aria-live="polite">本轮发言</p>
            <div ref="chatFeedRef" class="ag-chat-feed">
              <p v-for="message in orderedRoundChat" :key="message.id" :class="{ 'is-me': message.seat === mySeat }">
                <b>{{ seatLabel(message.seat) }} · {{ seatName(message.seat) }}<em v-if="message.seat === mySeat" class="ag-me-tag">你</em></b>
                <span>{{ message.text }}</span>
              </p>
              <p v-if="!roundChat.length" class="ag-chat-empty">还没有人发言。</p>
            </div>
          </div>
          <template v-if="client.speechSeat === mySeat">
            <div class="ag-chat-field">
              <textarea
                v-model="speechDraft"
                class="ag-chat-input"
                placeholder="说说你的判断…（最多 200 字）"
                @keydown="onSpeechKeydown"
              ></textarea>
              <span
                class="ag-char-count"
                :class="{ 'is-warn': speechCount >= MAX_CHAT_LENGTH - 10 && speechCount <= MAX_CHAT_LENGTH, 'is-over': speechCount > MAX_CHAT_LENGTH }"
              >{{ speechCount }} / {{ MAX_CHAT_LENGTH }}</span>
            </div>
            <div class="ag-chat-actions ag-sticky-action">
              <button type="button" class="btn btn-primary" :disabled="!speechDraft.trim() || speechCount > MAX_CHAT_LENGTH" @click="submitSpeech">发送发言</button>
              <button type="button" class="btn btn-ghost" @click="skipSpeech">说完了 · 下一位</button>
              <span v-if="sentFlash === 'speech'" class="ag-chat-sent" role="status">已发送</span>
            </div>
          </template>
        </section>

        <section v-else-if="client.phase === 'team' && isLeader" class="ag-seat-section" aria-live="polite">
          <p class="ag-mini-index">第 {{ client.round }} 轮 · 你是队长</p>
          <h1>你是队长：选 {{ requiredTeam }} 名队员 →</h1>
          <p class="ag-stage-lead">
            选出 <strong>{{ requiredTeam }}</strong> 名队员，提交后大家会投票。
          </p>
          <div class="ag-pick-grid">
            <button
              v-for="{ player } in orderedPlayers"
              :key="player.seat"
              type="button"
              class="ag-pick-btn"
              :class="{ picked: selectedTeam.includes(player.seat), self: player.seat === mySeat, 'is-me': player.seat === mySeat }"
              @click="toggleTeam(player.seat)"
            >
              <span>{{ player.avatar }}</span>
              <strong>{{ seatLabel(player.seat) }} · {{ player.name }}<em v-if="player.seat === mySeat" class="ag-me-tag">你</em></strong>
              <small>{{ player.seat === mySeat ? '你自己' : player.isBot ? '人机' : player.connected ? '在线' : '离线' }}</small>
            </button>
          </div>
          <div class="ag-pick-footer ag-sticky-action">
            <strong>{{ selectedTeam.length }} / {{ requiredTeam }} 已选</strong>
            <button class="btn btn-primary" type="button" :disabled="selectedTeam.length !== requiredTeam" @click="submitTeam">
              提交队伍 <span>→</span>
            </button>
          </div>
          <p v-if="client.rejectCount >= 4" class="ag-warn-strip">本轮已连续否决 4 次：再否决 1 次，坏人直接获胜。</p>
        </section>

        <section v-else-if="client.phase === 'team'" class="ag-seat-section" aria-live="polite">
          <p class="ag-mini-index">第 {{ client.round }} 轮 · 组队</p>
          <h1>等队长选人（选好会提示你）</h1>
          <p class="ag-stage-lead">
            第 {{ client.round }} 轮需要 <strong>{{ requiredTeam }}</strong> 名队员。
          </p>
          <div v-if="client.rejectCount > 0" class="ag-warn-strip">连续否决 {{ client.rejectCount }} / 5</div>
        </section>

        <section v-else-if="client.phase === 'vote'" class="ag-seat-section" aria-live="polite">
          <p class="ag-mini-index">第 {{ client.round }} 轮 · 投票</p>
          <h1>请投出你的一票</h1>
          <p class="ag-stage-lead">队长 {{ seatName(client.leader) }} 提名了这支队伍：</p>
          <div class="ag-team-strip">
            <span v-for="seatNo in orderedTeam" :key="seatNo" :class="{ 'is-me': seatNo === mySeat }">{{ client.players[seatNo].avatar }} {{ seatLabel(seatNo) }} · {{ client.players[seatNo].name }}<em v-if="seatNo === mySeat" class="ag-me-tag">你</em></span>
          </div>
          <div v-if="view?.yourVote === null" class="ag-vote-buttons ag-sticky-action">
            <button type="button" class="btn btn-primary" :disabled="voteRestriction === 'reject'" @click="vote(true)">赞成</button>
            <button type="button" class="btn btn-ghost" :disabled="voteRestriction === 'approve'" @click="vote(false)">反对</button>
          </div>
          <p v-else class="ag-your-vote" role="status" aria-live="polite">你已投票：<strong>{{ view?.yourVote ? '赞成' : '反对' }}</strong>，等其他人…</p>
          <p v-if="voteRestriction === 'approve'" class="ag-vote-rule">自定义规则：你是平民，只能投赞成票。</p>
          <p v-else-if="voteRestriction === 'reject'" class="ag-vote-rule">自定义规则：你是奥伯伦，只能投反对票。</p>
          <p class="ag-progress-text" role="status" aria-live="polite">已投 {{ client.voteCount }} / {{ client.count }}</p>
        </section>

        <section v-else-if="client.phase === 'discussion'" class="ag-seat-section ag-seat-discussion" aria-live="polite">
          <p class="ag-mini-index">第 {{ client.round }} 轮 · 投票结果</p>
          <h1>投票结果</h1>
          <p class="ag-stage-lead">票型已公开，看看每个人投了什么。</p>
          <div class="ag-next-step" :class="client.voteResult?.passed ? 'good' : 'failed'" role="status" aria-live="polite">
            <strong>{{ client.voteResult?.passed ? '通过' : '否决' }}</strong>
            <span>现在：讨论 {{ secondsLeft ?? PHASE_SECONDS.discussion }} 秒，然后房主叫停</span>
          </div>
          <div class="ag-vote-tally" :class="client.voteResult?.passed ? 'good' : 'failed'" aria-live="polite">
            <span class="ag-vote-verdict">{{ client.voteResult?.passed ? '通过' : '否决' }}</span>
            <strong>赞成 {{ client.voteResult?.yesCount ?? 0 }} 票</strong>
            <span>反对 {{ client.voteResult?.noCount ?? 0 }} 票</span>
          </div>
          <div v-if="client.voteResult" class="ag-vote-detail" aria-label="本轮逐人投票">
            <span
              v-for="{ player, seat } in orderedPlayers"
              :key="seat"
              :class="[client.voteResult.yes.includes(seat) ? 'yes' : 'no', { 'is-me': seat === mySeat }]"
            >
              {{ seatLabel(seat) }} · {{ player.name }}<em v-if="seat === mySeat" class="ag-me-tag">你</em> <b>{{ client.voteResult.yes.includes(seat) ? '赞成' : '反对' }}</b>
            </span>
          </div>
          <p class="ag-vote-private" aria-live="polite">每位玩家的投票已公开 · 可在「查看本局投票表」回看</p>
          <div class="ag-discussion-block">
            <p class="ag-mini-index">讨论阶段</p>
            <h2>现在：先讨论，等房主叫停</h2>
            <p>说说你的判断，然后等房主叫停。</p>
          </div>
          <div class="ag-chat-panel ag-discussion-chat">
            <p class="ag-chat-title" aria-live="polite">讨论发言 <span>剩 {{ secondsLeft ?? '—' }} 秒</span></p>
            <div ref="chatFeedRef" class="ag-chat-feed">
              <p v-for="message in orderedRoundChat" :key="message.id" :class="{ 'is-me': message.seat === mySeat }">
                <b>{{ seatLabel(message.seat) }} · {{ seatName(message.seat) }}<em v-if="message.seat === mySeat" class="ag-me-tag">你</em></b>
                <span>{{ message.text }}</span>
              </p>
              <p v-if="!roundChat.length" class="ag-chat-empty">还没有讨论发言，先说两句吧。</p>
            </div>
            <div class="ag-chat-actions ag-sticky-action">
              <div class="ag-chat-field">
                <textarea
                  v-model="chatDraft"
                  class="ag-chat-input"
                  placeholder="说点什么…（会同步到公共页面）"
                  @keydown="onChatKeydown"
                ></textarea>
                <span
                  class="ag-char-count"
                  :class="{ 'is-warn': chatCount >= MAX_CHAT_LENGTH - 10 && chatCount <= MAX_CHAT_LENGTH, 'is-over': chatCount > MAX_CHAT_LENGTH }"
                >{{ chatCount }} / {{ MAX_CHAT_LENGTH }}</span>
              </div>
              <button type="button" class="btn btn-primary" :disabled="!chatDraft.trim() || chatCount > MAX_CHAT_LENGTH" @click="sendChatMessage">发送</button>
              <span v-if="sentFlash === 'chat'" class="ag-chat-sent" role="status">已发送</span>
            </div>
          </div>
        </section>

        <section v-else-if="client.phase === 'mission'" class="ag-seat-section" aria-live="polite">
          <p class="ag-mini-index">第 {{ client.round }} 轮 · 任务</p>
          <h1>第 {{ client.round }} 次任务</h1>
          <div class="ag-team-strip">
            <span v-for="seatNo in orderedTeam" :key="seatNo" :class="{ 'is-me': seatNo === mySeat }">{{ client.players[seatNo].avatar }} {{ seatLabel(seatNo) }} · {{ client.players[seatNo].name }}<em v-if="seatNo === mySeat" class="ag-me-tag">你</em></span>
          </div>
          <template v-if="isMissionMember && view?.yourMissionChoice === null">
            <p class="ag-stage-lead">你是任务队员。选一张要交出的任务牌：</p>
            <div class="ag-mission-buttons ag-sticky-action">
              <button type="button" class="btn btn-primary ag-mission-choice" :class="{ picked: pendingMissionChoice === 'success' }" :aria-pressed="pendingMissionChoice === 'success'" :disabled="missionConfirming" @click="selectMissionChoice('success')">成功</button>
              <button v-if="view?.role?.camp === 'evil'" type="button" class="btn ag-btn-fail ag-mission-choice" :class="{ picked: pendingMissionChoice === 'fail' }" :aria-pressed="pendingMissionChoice === 'fail'" :disabled="missionConfirming" @click="selectMissionChoice('fail')">失败</button>
            </div>
            <button type="button" class="btn btn-primary ag-confirm-mission" :disabled="pendingMissionChoice === null || missionConfirming" @click="confirmMission">
              {{ missionConfirming ? '已提交，等其他人' : `确认出牌 · 已选 ${pendingMissionChoice ? 1 : 0}/1` }}
            </button>
            <p v-if="view?.role?.camp !== 'evil'" class="ag-fineprint">你是好人阵营，只能交“成功”。</p>
          </template>
          <p v-else-if="isMissionMember" class="ag-your-vote" role="status" aria-live="polite">
            已提交，等其他人：<strong>✓ {{ view?.yourMissionChoice === 'success' ? '成功' : '失败' }} 牌</strong>
          </p>
          <p v-else class="ag-stage-lead">你不在这次任务的队伍里。</p>
          <p class="ag-progress-text" role="status" aria-live="polite">任务牌已提交 {{ client.missionSubmittedCount }} / {{ client.team.length }}</p>
        </section>

        <section v-else-if="client.phase === 'assassination'" class="ag-seat-section" aria-live="polite">
          <p class="ag-mini-index">终章 · 刺杀</p>
          <h1>三次任务成功，进入刺杀</h1>
          <template v-if="view?.role?.id === 'assassin'">
            <p class="ag-stage-lead">你是刺客。只有你能决定：谁才是梅林？</p>
            <div class="ag-pick-grid">
              <button
                v-for="{ player } in orderedPlayers"
                :key="player.seat"
                type="button"
                class="ag-pick-btn"
                :class="{ picked: selectedTarget === player.seat, 'is-me': player.seat === mySeat }"
                :disabled="player.seat === mySeat"
                @click="selectedTarget = player.seat"
              >
                <span>{{ player.avatar }}</span>
                <strong>{{ seatLabel(player.seat) }} · {{ player.name }}<em v-if="player.seat === mySeat" class="ag-me-tag">你</em></strong>
                <small>{{ player.seat === mySeat ? '这是你' : '指认梅林' }}</small>
              </button>
            </div>
            <button class="btn btn-primary ag-ack-btn" type="button" :disabled="selectedTarget === null" @click="submitAssassination">
              指认 {{ selectedTarget === null ? '梅林' : seatName(selectedTarget) }} <span>→</span>
            </button>
          </template>
          <p v-else-if="view?.role?.camp === 'evil'" class="ag-stage-lead">只有刺客能指认梅林，请等他的决定。</p>
          <p v-else class="ag-stage-lead">刺客正在指认梅林，请稍等。</p>
        </section>

        <section v-else-if="client.phase === 'ended'" class="ag-seat-section ag-seat-ending" aria-live="polite">
          <p class="ag-mini-index">本局结束</p>
          <h1>{{ client.winner === 'good' ? '好人阵营获胜' : '坏人阵营获胜' }}</h1>
          <p v-if="client.endReason === 'five_rejects'" class="ag-stage-lead">
            连续五次组队提案被否决，坏人直接获胜。
          </p>
          <p v-else-if="client.assassinHit === true" class="ag-stage-lead">
            {{ seatName(client.assassinTarget ?? 0) }} 被指认为梅林——猜中了。坏人翻盘。
          </p>
          <p v-else-if="client.assassinHit === false" class="ag-stage-lead">
            {{ seatName(client.assassinTarget ?? 0) }} 不是梅林。梅林活了下来，好人获胜。
          </p>
          <p v-else class="ag-stage-lead">三次任务失败，坏人获胜。</p>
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
                <tr v-for="{ player } in orderedPlayers" :key="player.seat" :class="{ 'is-me': player.seat === mySeat }">
                  <td>{{ seatLabel(player.seat) }} {{ player.name }}</td>
                  <td v-for="proposal in client.fullVoteTable" :key="proposal.id">
                    {{ proposal.yes.includes(player.seat) ? '赞成' : proposal.no.includes(player.seat) ? '反对' : '—' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </details>
          <p class="ag-progress-text" role="status" aria-live="polite">本局身份已公开 · 等房主开下一局</p>
          <a class="btn btn-ghost" href="#boardgames">回到桌面游戏角</a>
        </section>

      </template>
    </main>
  </div>
</template>
