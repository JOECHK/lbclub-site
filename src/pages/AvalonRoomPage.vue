<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Peer from 'peerjs'
import type { DataConnection } from 'peerjs'
import AvalonTopBar from '../components/AvalonTopBar.vue'
import SeatQr from '../components/SeatQr.vue'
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
  inviteLink,
  isEvilRole,
  missionSize,
  phaseDescription,
  startGame,
  submitMission,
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
const connections = new Map<number, DataConnection>()
const seatOwners = new Map<number, string>()

const inviteUrl = computed(() => inviteLink(room.value.code))
const connectedCount = computed(() => room.value.players.filter((player) => player.connected).length)
const readyCount = computed(() => room.value.players.filter((player) => player.ready).length)
const allConnected = computed(() => room.value.players.every((player) => player.connected))
const botCount = computed(() => countBots(room.value))
const missionSizeNow = computed(() => (room.value.round > 0 ? missionSize(room.value) : 0))
const votesNeeded = computed(() => Math.floor(room.value.count / 2) + 1)
const clientState = computed(() => toClientState(room.value, roles.value.length ? roles.value : null))
const latestMission = computed(() => room.value.missionHistory[room.value.missionHistory.length - 1] ?? null)
const revealedRoles = computed(() => clientState.value.revealedRoles ?? [])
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

function seatNames(seats: number[]): string {
  return seats.map((seat) => playerName(seat)).join(' · ')
}

function peerErrorText(type: string | undefined): string {
  if (type === 'unavailable-id') return '房间码冲突：已有主持大屏在使用这个房间。请返回重新开一个房间。'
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
  const delay = room.value.phase === 'discussion' ? 4200 : 650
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
    sendError(conn, '房间码无效，请重新扫描房间大屏上的邀请二维码。')
    return
  }
  if (typeof action.clientId !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(action.clientId)) {
    sendError(conn, '入座请求无效，请刷新页面后重新扫码。')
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
}

function handleData(conn: DataConnection, raw: unknown) {
  if (!isClientAction(raw)) return
  if (raw.type === 'join') {
    acceptJoin(conn, raw)
    return
  }
  const seat = seatForConnection(conn)
  if (seat < 0) {
    sendError(conn, '请先扫描房间大屏上的邀请二维码入座。')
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
      error = castVote(room.value, seat, raw.approve === true)
      break
    case 'mission':
      error = submitMission(room.value, seat, raw.choice, isEvilRole(roles.value[seat]))
      break
    case 'assassinate':
      error = assassinate(room.value, seat, raw.target, roles.value)
      break
  }
  if (error) sendError(conn, error)
  else broadcast()
}

function startHost() {
  peer = new Peer(hostPeerId(room.value.code), { debug: 0 })
  peer.on('open', () => {
    if (!disposed) peerStatus.value = 'ready'
  })
  peer.on('connection', (conn) => {
    conn.on('data', (data: unknown) => handleData(conn, data))
    conn.on('close', () => dropConnection(conn))
    conn.on('error', () => dropConnection(conn))
  })
  peer.on('error', (error) => {
    if (disposed) return
    peerStatus.value = 'error'
    peerMessage.value = peerErrorText(error.type)
  })
  peer.on('disconnected', () => {
    if (!disposed) peer?.reconnect()
  })
}

function beginGame() {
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

onMounted(startHost)
onBeforeUnmount(() => {
  disposed = true
  if (botTimer !== null) {
    window.clearTimeout(botTimer)
    botTimer = null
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
        <p>正在建立房间大屏，请稍等。</p>
      </section>

      <section v-else-if="peerStatus === 'error'" class="ag-center-card ag-error-card">
        <p class="section-index">ROOM OFFLINE</p>
        <h1>房间没能启动</h1>
        <p>{{ peerMessage }}</p>
        <a class="btn btn-primary" href="#/avalon/play">返回重新创建 <span>→</span></a>
      </section>

      <template v-else>
        <header class="ag-room-head">
          <div>
            <p class="section-index">ROOM CODE / 给玩家看</p>
            <div class="ag-room-code">{{ room.code }}</div>
          </div>
          <div class="ag-room-status">
            <span class="ag-phase-chip">{{ PHASE_LABEL[room.phase] }}</span>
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
              active: card.round === room.round && ['team', 'vote', 'discussion', 'mission'].includes(room.phase),
              success: card.record?.success,
              fail: card.record && !card.record.success,
            }"
          >
            <span>0{{ card.round }}</span>
            <strong>{{ card.record ? (card.record.success ? '成功' : '失败') : '—' }}</strong>
            <small>{{ card.size }} 人</small>
          </div>
        </nav>

        <section v-if="room.phase === 'lobby'" class="ag-lobby">
          <div class="ag-section-copy">
            <p class="ag-mini-index">01 / LOBBY</p>
            <h1>一个二维码，全桌扫码入座</h1>
            <p>
              把这个二维码留在电脑大屏上。每位玩家用自己的手机扫同一个码，系统会按扫码顺序自动分配空位。
              全部入座后就开始发牌，<strong>身份只会出现在各自的手机上</strong>。
            </p>
          </div>

          <div class="ag-invite-layout">
            <article class="ag-invite-card">
              <p class="ag-invite-label">ROOM INVITE · 全桌共用一个码</p>
              <SeatQr :value="inviteUrl" :size="300" />
              <p class="ag-invite-code"><span>房间码</span><strong>{{ room.code }}</strong></p>
              <p class="ag-invite-hint">手机相机扫一扫 · 自动分配空位</p>
            </article>

            <div class="ag-invite-side">
              <div class="ag-invite-head">
                <strong>已入座 {{ connectedCount }} / {{ room.count }}</strong>
                <span>先扫先占座，满员即开局</span>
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
                    <small>{{ player.isBot ? '人机玩家 · 已入座' : player.connected ? '手机已连接 · 已入座' : '空位 · 等一位玩家扫码' }}</small>
                  </div>
                  <b class="ag-roster-badge">{{ player.isBot ? '人机' : player.connected ? '已入座' : '空位' }}</b>
                </article>
              </div>

              <div class="ag-lobby-actions">
                <p>已入座 <strong>{{ connectedCount }} / {{ room.count }}</strong></p>
                <button class="btn btn-primary" type="button" :disabled="!allConnected" @click="beginGame">
                  开始发牌 <span>→</span>
                </button>
              </div>
            </div>
          </div>

          <p class="ag-fineprint">
            基础局 · {{ room.count }} 人 · 点击“开始发牌”后，每位玩家的手机会出现一张只有自己看得见的身份牌。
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
          <p class="ag-stage-lead">赞成票需超过半数（至少 {{ votesNeeded }} 票）才能通过。请玩家在手机上投出“赞成”或“反对”。</p>
          <p class="ag-fineprint">大屏不会泄露每个人投了什么；所有票到齐后才会显示总票数。</p>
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
          <p class="ag-vote-private">🔒 个人投票不公开 · 仅公布合计票数</p>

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
