export type Camp = 'good' | 'evil'
export type Phase = 'lobby' | 'reveal' | 'team' | 'vote' | 'discussion' | 'mission' | 'assassination' | 'ended'
export type RoleId =
  | 'merlin'
  | 'percival'
  | 'servant'
  | 'morgana'
  | 'mordred'
  | 'oberon'
  | 'minion'
  | 'assassin'
export type MissionChoice = 'success' | 'fail'

export interface RoleDef {
  name: string
  en: string
  camp: Camp
  summary: string
  hint: string
}

export const ROLE_DEFS: Record<RoleId, RoleDef> = {
  merlin: {
    name: '梅林',
    en: 'MERLIN',
    camp: 'good',
    summary: '你能看见所有坏人——包括莫甘娜和奥伯伦——但看不见莫德雷德。',
    hint: '悄悄带路，别让刺客盯上你。',
  },
  percival: {
    name: '派西维尔',
    en: 'PERCIVAL',
    camp: 'good',
    summary: '你会看到梅林和莫甘娜两名候选人，但不知道谁是谁。',
    hint: '保护真梅林，也提防假扮梅林的莫甘娜。',
  },
  servant: {
    name: '平民',
    en: 'LOYAL SERVANT',
    camp: 'good',
    summary: '你没有开局信息，只能通过发言、投票和任务记录判断。',
    hint: '你永远只能出成功牌。',
  },
  morgana: {
    name: '莫甘娜',
    en: 'MORGANA',
    camp: 'evil',
    summary: '在派西维尔眼里，你和梅林是两个分不清的候选人。梅林仍能看见你。',
    hint: '伪装成梅林，把好人带偏。',
  },
  mordred: {
    name: '莫德雷德',
    en: 'MORDRED',
    camp: 'evil',
    summary: '梅林看不见你；其他坏人认识你（奥伯伦除外）。',
    hint: '藏在阴影里，是坏人最大的信息优势。',
  },
  oberon: {
    name: '奥伯伦',
    en: 'OBERON',
    camp: 'evil',
    summary: '你看不见其他坏人，其他坏人也看不见你；但梅林能看见你。',
    hint: '独来独往的坏人，只能靠自己找队友。',
  },
  minion: {
    name: '士兵',
    en: 'MINION',
    camp: 'evil',
    summary: '你认识其他坏人（奥伯伦除外），可以出成功或失败。',
    hint: '普通爪牙，最容易混进好人的队伍。',
  },
  assassin: {
    name: '刺客',
    en: 'ASSASSIN',
    camp: 'evil',
    summary: '三次任务成功后，与邪恶阵营一起指认梅林。',
    hint: '猜中梅林，坏人立刻翻盘。',
  },
}

export const AVATARS = ['🦉', '🦊', '🐺', '🐻', '🐯', '🦁', '🐸', '🦅', '🐙', '🦄']

export interface PlayerRow {
  players: number
  good: number
  evil: number
  sizes: number[]
  doubleRound?: number
}

export const PLAYER_ROWS: PlayerRow[] = [
  { players: 5, good: 3, evil: 2, sizes: [2, 3, 2, 3, 3] },
  { players: 6, good: 4, evil: 2, sizes: [2, 3, 4, 3, 4] },
  { players: 7, good: 4, evil: 3, sizes: [2, 3, 3, 4, 4], doubleRound: 4 },
  { players: 8, good: 5, evil: 3, sizes: [3, 4, 4, 5, 5], doubleRound: 4 },
  { players: 9, good: 6, evil: 3, sizes: [3, 4, 4, 5, 5], doubleRound: 4 },
  { players: 10, good: 6, evil: 4, sizes: [3, 4, 4, 5, 5], doubleRound: 4 },
]

export function getPlayerRow(count: number): PlayerRow {
  const row = PLAYER_ROWS.find((item) => item.players === count)
  if (!row) throw new Error(`不支持的玩家人数：${count}`)
  return row
}

/**
 * 基础局发牌表：只使用规则手册里的八个基础角色，不含扩展。
 * 每个座位一张角色牌；顺序由开局时的安全洗牌决定。
 */
export const BASE_DECKS: Record<number, RoleId[]> = {
  5: ['merlin', 'percival', 'servant', 'morgana', 'mordred'],
  6: ['merlin', 'percival', 'servant', 'servant', 'morgana', 'assassin'],
  7: ['merlin', 'percival', 'servant', 'servant', 'morgana', 'assassin', 'mordred'],
  8: ['merlin', 'percival', 'servant', 'servant', 'servant', 'morgana', 'assassin', 'minion'],
  9: ['merlin', 'percival', 'servant', 'servant', 'servant', 'servant', 'morgana', 'assassin', 'oberon'],
  10: ['merlin', 'percival', 'servant', 'servant', 'servant', 'servant', 'morgana', 'assassin', 'mordred', 'oberon'],
}

export interface Player {
  seat: number
  name: string
  avatar: string
  connected: boolean
  ready: boolean
  isBot: boolean
}

export interface VoteResult {
  yes: number[]
  no: number[]
  passed: boolean
}

/** 公开给所有客户端的投票结果：只有合计票数，不包含任何人的单独投票。 */
export interface VoteSummary {
  yesCount: number
  noCount: number
  passed: boolean
}

export interface MissionRecord {
  round: number
  team: number[]
  fails: number
  threshold: number
  success: boolean
  vote: VoteResult | null
}

export interface GameState {
  code: string
  count: number
  phase: Phase
  round: number
  leader: number
  rejectCount: number
  team: number[]
  votes: Array<boolean | null>
  voteResult: VoteResult | null
  missionActions: Array<MissionChoice | null>
  missionHistory: MissionRecord[]
  assassinTarget: number | null
  assassinHit: boolean | null
  winner: Camp | null
  players: Player[]
}

export interface RevealedRole {
  seat: number
  roleId: RoleId
  name: string
  camp: Camp
}

export interface ClientState {
  code: string
  count: number
  phase: Phase
  round: number
  leader: number
  rejectCount: number
  team: number[]
  voteCount: number
  voteResult: VoteSummary | null
  missionSubmittedCount: number
  missionHistory: Omit<MissionRecord, 'vote'>[]
  assassinTarget: number | null
  assassinHit: boolean | null
  winner: Camp | null
  players: Player[]
  revealedRoles: RevealedRole[] | null
}

export interface RoleView extends RoleDef {
  id: RoleId
  knowledge: { label: string; seats: number[] }[]
}

export interface PlayerView {
  state: ClientState
  seat: number
  role: RoleView | null
  yourVote: boolean | null
  yourMissionChoice: MissionChoice | null
}

export function createRoom(code: string, count: number): GameState {
  getPlayerRow(count)
  return {
    code,
    count,
    phase: 'lobby',
    round: 0,
    leader: 0,
    rejectCount: 0,
    team: [],
    votes: Array(count).fill(null),
    voteResult: null,
    missionActions: Array(count).fill(null),
    missionHistory: [],
    assassinTarget: null,
    assassinHit: null,
    winner: null,
    players: Array.from({ length: count }, (_, seat) => ({
      seat,
      name: `玩家 ${seat + 1}`,
      avatar: AVATARS[seat % AVATARS.length],
      connected: false,
      ready: false,
      isBot: false,
    })),
  }
}

function randomInt(max: number): number {
  if (max <= 1) return 0
  const buf = new Uint32Array(1)
  globalThis.crypto.getRandomValues(buf)
  return buf[0] % max
}

export function shuffle<T>(list: readonly T[]): T[] {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** 开局或同座再来一局。返回按座位排列的角色列表，角色只留在房主端。 */
export function startGame(state: GameState): RoleId[] | null {
  if (state.phase !== 'lobby' && state.phase !== 'ended') return null
  const deck = BASE_DECKS[state.count]
  if (!deck || deck.length !== state.count) return null
  const roles = shuffle(deck)
  state.phase = 'reveal'
  state.round = 1
  state.leader = randomInt(state.count)
  state.rejectCount = 0
  state.team = []
  state.votes = Array(state.count).fill(null)
  state.voteResult = null
  state.missionActions = Array(state.count).fill(null)
  state.missionHistory = []
  state.assassinTarget = null
  state.assassinHit = null
  state.winner = null
  state.players.forEach((player) => {
    player.ready = false
  })
  return roles
}

export function missionSize(state: GameState): number {
  return getPlayerRow(state.count).sizes[Math.max(0, state.round - 1)] ?? 0
}

export function acknowledgeRole(state: GameState, seat: number): string | null {
  if (state.phase !== 'reveal') return '现在不在身份确认阶段'
  if (!state.players[seat]) return '座位不存在'
  state.players[seat].ready = true
  if (state.players.every((player) => player.ready)) {
    state.phase = 'team'
  }
  return null
}

export function chooseTeam(state: GameState, actor: number, seats: number[]): string | null {
  if (state.phase !== 'team') return '现在不在组队阶段'
  if (actor !== state.leader) return '只有当前队长可以选择队伍'
  const expected = missionSize(state)
  const unique = new Set(seats)
  if (seats.length !== expected || unique.size !== seats.length) return `请选择 ${expected} 名不同的玩家`
  if (seats.some((seat) => !Number.isInteger(seat) || seat < 0 || seat >= state.count)) return '队伍中有无效座位'
  state.team = [...seats].sort((a, b) => a - b)
  state.voteResult = null
  state.votes = Array(state.count).fill(null)
  state.missionActions = Array(state.count).fill(null)
  if (state.rejectCount >= 4) {
    // 参考站规则：同一轮连续 4 次否决后，第 5 名队长的队伍直接执行任务。
    state.phase = 'mission'
  } else {
    state.phase = 'vote'
  }
  return null
}

export function castVote(state: GameState, seat: number, approve: boolean): string | null {
  if (state.phase !== 'vote') return '现在不在投票阶段'
  if (!state.players[seat]) return '座位不存在'
  if (state.votes[seat] !== null) return '你已经投过票了'
  state.votes[seat] = approve
  if (state.votes.every((vote) => vote !== null)) {
    const yes = state.votes.map((vote, index) => (vote ? index : -1)).filter((index) => index >= 0)
    const no = state.votes.map((vote, index) => (vote === false ? index : -1)).filter((index) => index >= 0)
    const passed = yes.length > state.count / 2
    state.voteResult = { yes, no, passed }
    // 票型先公开，所有人讨论后再由大屏把流程推进到任务或下一任队长。
    state.phase = 'discussion'
  }
  return null
}

export function continueAfterDiscussion(state: GameState): string | null {
  if (state.phase !== 'discussion') return '现在不在讨论阶段'
  const result = state.voteResult
  if (!result) return '没有可确认的投票结果'
  if (result.passed) {
    state.phase = 'mission'
    state.missionActions = Array(state.count).fill(null)
  } else {
    state.rejectCount += 1
    state.leader = (state.leader + 1) % state.count
    state.team = []
    state.phase = 'team'
  }
  return null
}

export function submitMission(
  state: GameState,
  seat: number,
  choice: MissionChoice,
  isEvil: boolean,
): string | null {
  if (state.phase !== 'mission') return '现在不在任务阶段'
  if (!state.team.includes(seat)) return '只有任务队员可以出任务牌'
  if (state.missionActions[seat] !== null) return '你已经出过任务牌了'
  if (choice !== 'success' && choice !== 'fail') return '无效的任务牌'
  if (!isEvil && choice === 'fail') return '好人阵营只能选择成功'
  state.missionActions[seat] = choice
  if (!state.team.every((member) => state.missionActions[member] !== null)) return null

  const fails = state.team.filter((member) => state.missionActions[member] === 'fail').length
  const row = getPlayerRow(state.count)
  const threshold = row.doubleRound === state.round ? 2 : 1
  const success = fails < threshold
  state.missionHistory.push({
    round: state.round,
    team: [...state.team],
    fails,
    threshold,
    success,
    vote: state.voteResult ? { ...state.voteResult, yes: [...state.voteResult.yes], no: [...state.voteResult.no] } : null,
  })

  const goodWins = state.missionHistory.filter((item) => item.success).length
  const evilWins = state.missionHistory.filter((item) => !item.success).length
  if (evilWins >= 3) {
    state.phase = 'ended'
    state.winner = 'evil'
  } else if (goodWins >= 3) {
    state.phase = 'assassination'
    state.assassinTarget = null
    state.assassinHit = null
  } else {
    state.round += 1
    state.leader = (state.leader + 1) % state.count
    state.rejectCount = 0
    state.team = []
    state.votes = Array(state.count).fill(null)
    state.voteResult = null
    state.missionActions = Array(state.count).fill(null)
    state.phase = 'team'
  }
  return null
}

export function isEvilRole(role: RoleId | undefined): boolean {
  return !!role && ROLE_DEFS[role].camp === 'evil'
}

export function assassinate(
  state: GameState,
  actor: number,
  target: number,
  roles: readonly RoleId[],
): string | null {
  if (state.phase !== 'assassination') return '现在不在刺杀阶段'
  if (!isEvilRole(roles[actor])) return '只有邪恶阵营可以指认梅林'
  if (!Number.isInteger(target) || target < 0 || target >= state.count || target === actor) return '请选择另一位玩家'
  state.assassinTarget = target
  state.assassinHit = roles[target] === 'merlin'
  state.winner = state.assassinHit ? 'evil' : 'good'
  state.phase = 'ended'
  return null
}

export function knowledgeFor(seat: number, roles: readonly RoleId[]): { label: string; seats: number[] }[] {
  const role = roles[seat]
  if (!role) return []
  if (role === 'merlin') {
    return [
      {
        label: '你能看见的坏人',
        seats: roles
          .map((item, index) => (ROLE_DEFS[item].camp === 'evil' && item !== 'mordred' ? index : -1))
          .filter((index) => index >= 0),
      },
    ]
  }
  if (role === 'percival') {
    return [
      {
        label: '梅林候选人',
        seats: roles.map((item, index) => (item === 'merlin' || item === 'morgana' ? index : -1)).filter((index) => index >= 0),
      },
    ]
  }
  if (role !== 'oberon' && ROLE_DEFS[role].camp === 'evil') {
    return [
      {
        label: '你认识的邪恶同伴',
        seats: roles
          .map((item, index) => (index !== seat && item !== 'oberon' && ROLE_DEFS[item].camp === 'evil' ? index : -1))
          .filter((index) => index >= 0),
      },
    ]
  }
  return []
}

function roleView(seat: number, roles: readonly RoleId[] | null): RoleView | null {
  const role = roles?.[seat]
  if (!role) return null
  return {
    id: role,
    ...ROLE_DEFS[role],
    knowledge: knowledgeFor(seat, roles),
  }
}

export function toClientState(state: GameState, roles?: readonly RoleId[] | null): ClientState {
  const revealedRoles =
    state.phase === 'ended' && roles
      ? roles.map((role, seat) => ({
          seat,
          roleId: role,
          name: ROLE_DEFS[role].name,
          camp: ROLE_DEFS[role].camp,
        }))
      : null
  return {
    code: state.code,
    count: state.count,
    phase: state.phase,
    round: state.round,
    leader: state.leader,
    rejectCount: state.rejectCount,
    team: [...state.team],
    voteCount: state.votes.filter((vote) => vote !== null).length,
    voteResult: state.voteResult
      ? {
          yesCount: state.voteResult.yes.length,
          noCount: state.voteResult.no.length,
          passed: state.voteResult.passed,
        }
      : null,
    missionSubmittedCount: state.team.filter((member) => state.missionActions[member] !== null).length,
    missionHistory: state.missionHistory.map((item) => ({
      round: item.round,
      team: [...item.team],
      fails: item.fails,
      threshold: item.threshold,
      success: item.success,
    })),
    assassinTarget: state.assassinTarget,
    assassinHit: state.assassinHit,
    winner: state.winner,
    players: state.players.map((player) => ({ ...player })),
    revealedRoles,
  }
}

export function toPlayerView(state: GameState, seat: number, roles: readonly RoleId[] | null): PlayerView {
  return {
    state: toClientState(state, roles),
    seat,
    role: roleView(seat, roles),
    yourVote: state.phase === 'vote' ? state.votes[seat] : null,
    yourMissionChoice: state.phase === 'mission' ? state.missionActions[seat] : null,
  }
}

export const PHASE_LABEL: Record<Phase, string> = {
  lobby: '等待入座',
  reveal: '身份确认',
  team: '团队建立',
  vote: '队伍投票',
  discussion: '投票讨论',
  mission: '任务执行',
  assassination: '刺杀阶段',
  ended: '本局结束',
}

export function phaseDescription(state: ClientState): string {
  if (state.phase === 'lobby') return '等待所有玩家扫码入座'
  if (state.phase === 'reveal') return '每位玩家只在手机上查看自己的身份'
  if (state.phase === 'team') return `${state.players[state.leader]?.name ?? '队长'} 正在选择 ${Math.max(0, state.round)} 号任务的队伍`
  if (state.phase === 'vote') return `已投票 ${state.voteCount} / ${state.count}`
  if (state.phase === 'discussion') {
    const result = state.voteResult
    if (!result) return '投票结束，请先讨论'
    return `投票${result.passed ? '通过' : '未通过'}：赞成 ${result.yesCount} · 反对 ${result.noCount}，请先讨论`
  }
  if (state.phase === 'mission') return `任务队员已提交 ${state.missionSubmittedCount} / ${state.team.length}`
  if (state.phase === 'assassination') return '三次任务成功，邪恶阵营正在指认梅林'
  return state.winner === 'good' ? '好人阵营获胜' : '坏人阵营获胜'
}

export function makeRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const bytes = new Uint8Array(6)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (value) => letters[value % letters.length]).join('')
}

export function hostPeerId(code: string): string {
  return `lbc-avalon-v1-${code.toLowerCase()}`
}

export function inviteLink(code: string): string {
  const base = window.location.href.split('#')[0]
  return `${base}#/avalon/join/${code}`
}
