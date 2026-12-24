export type Camp = 'good' | 'evil'
export type Phase = 'lobby' | 'reveal' | 'speech' | 'team' | 'vote' | 'discussion' | 'mission' | 'assassination' | 'ended'
export type EndReason = 'evil_missions' | 'five_rejects' | 'assassination' | 'good_survives'
export const AVALON_STEPS = ['看身份', '轮流发言', '组队', '投票', '讨论', '出任务', '刺杀'] as const

export function phaseStepIndex(phase: Phase): number {
  if (phase === 'lobby' || phase === 'reveal') return 0
  if (phase === 'speech') return 1
  if (phase === 'team') return 2
  if (phase === 'vote') return 3
  if (phase === 'discussion') return 4
  if (phase === 'mission') return 5
  if (phase === 'assassination') return 6
  return AVALON_STEPS.length
}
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
    hint: '你永远只能出成功牌。本局自定义规则：平民只能投赞成票。',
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
    hint: '独来独往的坏人，只能靠自己找队友。本局自定义规则：奥伯伦只能投反对票。',
  },
  minion: {
    name: '爪牙',
    en: 'MINION',
    camp: 'evil',
    summary: '你认识其他坏人（奥伯伦除外），可以出成功或失败。',
    hint: '普通爪牙，最容易混进好人的队伍。',
  },
  assassin: {
    name: '刺客',
    en: 'ASSASSIN',
    camp: 'evil',
    summary: '三次任务成功后，只有你能指认梅林。',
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

export const AVALON_RULE_VERSION = '标准阿瓦隆 · 本桌自定义票规'

export const AVALON_CORE_RULES = [
  '胜利：好人完成 3 次任务后进入刺杀；刺客猜中梅林则坏人翻盘，猜错则好人获胜。坏人让 3 次任务失败即胜。',
  '投票：赞成票超过半数通过；连续 5 次组队提案被否决，坏人立即获胜。',
  '任务：失败票达到本轮门槛即失败（7 人及以上第 4 轮双失败，要 2 张；其余轮 1 张）。本桌自定义：平民只能投赞成，奥伯伦只能投反对。',
]

export interface AvalonPhaseGuide {
  phase: Phase
  title: string
  text: string
}

export const AVALON_PHASE_GUIDE: AvalonPhaseGuide[] = [
  { phase: 'lobby', title: '等待入座', text: '人齐后自动发牌；开局前会公示本桌配置。' },
  { phase: 'reveal', title: '看身份', text: '在手机上按住查看自己的身份，松手即遮，不公开。' },
  { phase: 'speech', title: '轮流发言', text: '从队长起按座位顺序；每人秒数按人数自动分配，当前玩家点「说完了」可提前交棒，超时只提醒。' },
  { phase: 'team', title: '组队', text: '队长提名本轮任务人数，人够后才能提交。' },
  { phase: 'vote', title: '投票', text: '所有人投赞成或反对，赞成票超过半数才通过。' },
  { phase: 'discussion', title: '讨论', text: '逐人票型公开；讨论后由房主叫停，进入任务或换队长。' },
  { phase: 'mission', title: '出任务', text: '任务队员暗选成功或失败，失败票达到门槛则该次任务失败。' },
  { phase: 'assassination', title: '刺杀', text: '好人 3 次任务成功后，刺客指认梅林；猜中坏人胜，猜错好人胜。' },
  { phase: 'ended', title: '本局结束', text: '查看结果；房主可以开下一局。' },
]

/** 开局前 lobby 公示用的一句话配置摘要。 */
export function avalonConfigSummary(count: number): string {
  const row = getPlayerRow(count)
  const doubleLine = row.doubleRound ? ` · 第 ${row.doubleRound} 轮双失败` : ''
  return `${count} 人局 · 好人 ${row.good} / 坏人 ${row.evil} · 5 轮任务人数 ${row.sizes.join(' / ')}${doubleLine} · 连续 5 次否决坏人胜`
}

/**
 * 基础局发牌表：只使用规则手册里的八个基础角色，不含扩展。
 * 每个座位一张角色牌；顺序由开局时的安全洗牌决定。
 */
export const BASE_DECKS: Record<number, RoleId[]> = {
  5: ['merlin', 'percival', 'servant', 'morgana', 'assassin'],
  6: ['merlin', 'percival', 'servant', 'servant', 'morgana', 'assassin'],
  7: ['merlin', 'percival', 'servant', 'servant', 'morgana', 'assassin', 'oberon'],
  8: ['merlin', 'percival', 'servant', 'servant', 'servant', 'morgana', 'assassin', 'minion'],
  9: ['merlin', 'percival', 'servant', 'servant', 'servant', 'servant', 'morgana', 'assassin', 'mordred'],
  10: ['merlin', 'percival', 'servant', 'servant', 'servant', 'servant', 'morgana', 'assassin', 'mordred', 'oberon'],
}

/**
 * R-09：自定义配牌可选的基础角色池（只用规则手册八个基础角色，不含扩展）。
 */
export const ROLE_CONFIG_POOL: RoleId[] = ['merlin', 'percival', 'servant', 'morgana', 'mordred', 'oberon', 'minion', 'assassin']

/** R-09：返回自定义牌组的全部校验错误；空数组 = 合法。 */
export function roleDeckErrors(count: number, deck: readonly RoleId[]): string[] {
  const errors: string[] = []
  const row = PLAYER_ROWS.find((item) => item.players === count)
  if (!row) return [`不支持的玩家人数：${count}`]
  if (!Array.isArray(deck)) return ['角色配置无效']
  const list = deck as readonly RoleId[]
  const unknown = Array.from(new Set(list.filter((role) => !ROLE_CONFIG_POOL.includes(role))))
  if (unknown.length) errors.push(`未知角色：${unknown.join('、')}`)
  const merlin = list.filter((role) => role === 'merlin').length
  if (merlin !== 1) errors.push(`必须且只能有 1 名梅林，当前 ${merlin} 名`)
  const assassin = list.filter((role) => role === 'assassin').length
  if (assassin !== 1) errors.push(`必须且只能有 1 名刺客，当前 ${assassin} 名`)
  if (list.length !== count) errors.push(`牌组共 ${list.length} 张，必须正好 ${count} 张`)
  const good = list.filter((role) => ROLE_DEFS[role]?.camp === 'good').length
  const evil = list.length - good
  if (good !== row.good || evil !== row.evil) {
    errors.push(`阵营名额不符：好人 ${good} 名 / 坏人 ${evil} 名，应为 好人 ${row.good} 名 / 坏人 ${row.evil} 名`)
  }
  return errors
}

/** R-09：校验自定义牌组，合法返回 null，否则返回第一条错误。 */
export function validateRoleDeck(count: number, deck: readonly RoleId[]): string | null {
  return roleDeckErrors(count, deck)[0] ?? null
}

/** R-09：把牌组压缩成公示用的角色数量摘要（只谈角色数量，不含任何座位分配）。 */
export function roleDeckSummary(deck: readonly RoleId[]): string {
  const counts = new Map<RoleId, number>()
  for (const role of deck) counts.set(role, (counts.get(role) ?? 0) + 1)
  return ROLE_CONFIG_POOL.filter((role) => (counts.get(role) ?? 0) > 0)
    .map((role) => `${ROLE_DEFS[role].name} ${counts.get(role)}`)
    .join(' · ')
}

export interface RoleConfigView {
  mode: 'standard' | 'custom'
  summary: string
  errors: string[]
}

/** R-09：lobby 公示用的角色配置视图（标准/自定义 + 摘要 + 校验错误），全部是公开信息。 */
export function roleConfigOf(state: GameState): RoleConfigView {
  const custom = state.roleDeck ?? null
  const deck = custom === null ? (BASE_DECKS[state.count] ?? []) : custom
  const errors = custom === null ? [] : roleDeckErrors(state.count, custom)
  return {
    mode: custom === null ? 'standard' : 'custom',
    summary: `${custom === null ? '标准配置' : '自定义配置'}：${roleDeckSummary(deck)}`,
    errors,
  }
}

/**
 * R-09：房主设置本桌角色配置（null = 恢复标准牌组）。仅 lobby 可用。
 * 不合法也先存下让界面标红并禁止开局；返回第一条错误，合法返回 null；非 lobby 返回错误文案。
 */
export function setRoleDeck(state: GameState, deck: readonly RoleId[] | null): string | null {
  if (state.phase !== 'lobby') return '只能在等待入座阶段调整角色配置'
  state.roleDeck = deck === null ? null : [...deck]
  return deck === null ? null : (roleDeckErrors(state.count, deck)[0] ?? null)
}

export interface Player {
  seat: number
  name: string
  avatar: string
  connected: boolean
  ready: boolean
  isBot: boolean
}

/** 各阶段显示给玩家的倒计时（秒）。0 表示该阶段不设时限。 */
export const PHASE_SECONDS: Record<Phase, number> = {
  lobby: 0,
  reveal: 120,
  speech: 15,
  team: 60,
  vote: 30,
  discussion: 45,
  mission: 60,
  assassination: 45,
  ended: 0,
}

/** 整轮发言预算（秒）：人数越多，每人越短，但一轮总时长不超过这个数。 */
export const SPEECH_TOTAL_SECONDS = 90

/** 5–10 人自动分配发言秒数：总预算 90 秒封顶，每人最多 20 秒。 */
export function speechSecondsFor(count: number): number {
  if (count < 5 || count > 10) return PHASE_SECONDS.speech
  return Math.max(8, Math.min(20, Math.floor(SPEECH_TOTAL_SECONDS / count)))
}

/** 各阶段实际倒计时秒数；发言阶段按人数自动分配。 */
export function phaseSecondsFor(phase: Phase, count: number): number {
  return phase === 'speech' ? speechSecondsFor(count) : PHASE_SECONDS[phase]
}

function enterPhase(state: GameState, phase: Phase): void {
  state.phase = phase
  const seconds = phaseSecondsFor(phase, state.count)
  state.phaseEndsAt = seconds > 0 ? Date.now() + seconds * 1000 : null
}

/** 每一轮从当前队长开始，按座位轮流发言。 */
function beginSpeech(state: GameState): void {
  state.speechOrder = Array.from({ length: state.count }, (_, index) => (state.leader + index) % state.count)
  state.speechIndex = 0
  enterPhase(state, 'speech')
}

function nextSpeech(state: GameState): void {
  if (state.speechIndex + 1 >= state.speechOrder.length) {
    enterPhase(state, 'team')
    return
  }
  state.speechIndex += 1
  state.phaseEndsAt = Date.now() + speechSecondsFor(state.count) * 1000
}

export interface VoteResult {
  yes: number[]
  no: number[]
  passed: boolean
}

/** 公开给所有人的投票结果：票数合计和每位玩家投了什么同时公开。 */
export interface VoteSummary {
  yesCount: number
  noCount: number
  passed: boolean
  yes: number[]
  no: number[]
}

/** 对局中公开的提案摘要：每次投票结束后立即公开逐人票型。 */
export interface ProposalSummary {
  id: number
  round: number
  leader: number
  team: number[]
  yesCount: number
  noCount: number
  passed: boolean
  yes: number[]
  no: number[]
}

/** 完整投票表：每次投票结束后即可查看，也用于赛后复盘。 */
export interface ProposalRecord {
  id: number
  round: number
  leader: number
  team: number[]
  yes: number[]
  no: number[]
  passed: boolean
}

export interface ChatMessage {
  id: number
  seat: number
  round: number
  text: string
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
  /** R-09：自定义角色牌组；null = 使用 BASE_DECKS 的标准配置。 */
  roleDeck: RoleId[] | null
  phase: Phase
  round: number
  leader: number
  rejectCount: number
  team: number[]
  votes: Array<boolean | null>
  voteResult: VoteResult | null
  missionActions: Array<MissionChoice | null>
  missionHistory: MissionRecord[]
  proposalHistory: ProposalRecord[]
  speechOrder: number[]
  speechIndex: number
  chatLog: ChatMessage[]
  chatSeq: number
  phaseEndsAt: number | null
  assassinTarget: number | null
  assassinHit: boolean | null
  winner: Camp | null
  endReason: EndReason | null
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
  /** R-09：公开的角色配置摘要与校验错误（绝不含座位分配）。 */
  roleConfig: RoleConfigView
  phase: Phase
  round: number
  leader: number
  rejectCount: number
  team: number[]
  voteCount: number
  voteResult: VoteSummary | null
  missionSubmittedCount: number
  missionHistory: Omit<MissionRecord, 'vote'>[]
  proposalHistory: ProposalSummary[]
  fullVoteTable: ProposalRecord[] | null
  speechSeat: number | null
  speechPosition: number
  chatLog: ChatMessage[]
  phaseEndsAt: number | null
  assassinTarget: number | null
  assassinHit: boolean | null
  winner: Camp | null
  endReason: EndReason | null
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
    roleDeck: null,
    phase: 'lobby',
    round: 0,
    leader: 0,
    rejectCount: 0,
    team: [],
    votes: Array(count).fill(null),
    voteResult: null,
    missionActions: Array(count).fill(null),
    missionHistory: [],
    proposalHistory: [],
    speechOrder: [],
    speechIndex: 0,
    chatLog: [],
    chatSeq: 0,
    phaseEndsAt: null,
    assassinTarget: null,
    assassinHit: null,
    winner: null,
    endReason: null,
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
  const custom = state.roleDeck ?? null
  const deck = custom === null ? BASE_DECKS[state.count] : custom
  if (!deck || deck.length !== state.count) return null
  if (custom !== null && roleDeckErrors(state.count, custom).length > 0) return null
  const roles = shuffle(deck)
  enterPhase(state, 'reveal')
  state.round = 1
  state.leader = randomInt(state.count)
  state.rejectCount = 0
  state.team = []
  state.votes = Array(state.count).fill(null)
  state.voteResult = null
  state.missionActions = Array(state.count).fill(null)
  state.missionHistory = []
  state.proposalHistory = []
  state.speechOrder = []
  state.speechIndex = 0
  state.chatLog = []
  state.chatSeq = 0
  state.assassinTarget = null
  state.assassinHit = null
  state.winner = null
  state.endReason = null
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
    beginSpeech(state)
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
  enterPhase(state, 'vote')
  return null
}

/**
 * 用户自定义房规：
 * - 平民（servant）只能投赞成票；
 * - 奥伯伦（oberon）只能投反对票。
 * 返回 null 表示没有限制。
 */
export function voteRestrictionFor(role: RoleId | undefined): 'approve' | 'reject' | null {
  if (role === 'servant') return 'approve'
  if (role === 'oberon') return 'reject'
  return null
}

export function castVote(state: GameState, seat: number, approve: boolean, role?: RoleId | null): string | null {
  if (state.phase !== 'vote') return '现在不在投票阶段'
  if (!state.players[seat]) return '座位不存在'
  if (state.votes[seat] !== null) return '你已经投过票了'
  const restriction = voteRestrictionFor(role ?? undefined)
  if (restriction === 'approve' && !approve) return '自定义规则：平民只能投赞成票'
  if (restriction === 'reject' && approve) return '自定义规则：奥伯伦只能投反对票'
  state.votes[seat] = approve
  if (state.votes.every((vote) => vote !== null)) {
    const yes = state.votes.map((vote, index) => (vote ? index : -1)).filter((index) => index >= 0)
    const no = state.votes.map((vote, index) => (vote === false ? index : -1)).filter((index) => index >= 0)
    const passed = yes.length > state.count / 2
    state.voteResult = { yes, no, passed }
    state.proposalHistory.push({
      id: state.proposalHistory.length + 1,
      round: state.round,
      leader: state.leader,
      team: [...state.team],
      yes: [...yes],
      no: [...no],
      passed,
    })
    // 逐人票型随 voteResult 同时公开；所有人讨论后再由大屏把流程推进到任务或新队长。
    enterPhase(state, 'discussion')
  }
  return null
}

export function continueAfterDiscussion(state: GameState): string | null {
  if (state.phase !== 'discussion') return '现在不在讨论阶段'
  const result = state.voteResult
  if (!result) return '没有可确认的投票结果'
  if (result.passed) {
    enterPhase(state, 'mission')
    state.missionActions = Array(state.count).fill(null)
  } else {
    state.rejectCount += 1
    if (state.rejectCount >= 5) {
      state.winner = 'evil'
      state.endReason = 'five_rejects'
      enterPhase(state, 'ended')
      return null
    }
    state.leader = (state.leader + 1) % state.count
    state.team = []
    beginSpeech(state)
  }
  return null
}

/** 轮到时在手机上发送一句发言；讨论阶段任何玩家都可以继续补充。 */
export function sendChat(state: GameState, seat: number, text: string): string | null {
  if (state.phase !== 'speech' && state.phase !== 'discussion') return '现在不是发言时间'
  if (!state.players[seat]) return '座位不存在'
  const clean = typeof text === 'string' ? text.trim().slice(0, 200) : ''
  if (!clean) return '请输入发言内容'
  if (state.phase === 'speech' && state.speechOrder[state.speechIndex] !== seat) return '还没轮到你发言'
  state.chatLog.push({ id: state.chatSeq, seat, round: state.round, text: clean })
  state.chatSeq += 1
  if (state.phase === 'speech') nextSpeech(state)
  return null
}

/** 当前发言者可以交棒跳过发言。 */
export function passSpeech(state: GameState, seat: number): string | null {
  if (state.phase !== 'speech') return '现在不在发言阶段'
  if (state.speechOrder[state.speechIndex] !== seat) return '还没轮到你发言'
  nextSpeech(state)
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
    enterPhase(state, 'ended')
    state.winner = 'evil'
    state.endReason = 'evil_missions'
  } else if (goodWins >= 3) {
    enterPhase(state, 'assassination')
    state.assassinTarget = null
    state.assassinHit = null
    state.endReason = null
  } else {
    state.round += 1
    state.leader = (state.leader + 1) % state.count
    state.rejectCount = 0
    state.team = []
    state.votes = Array(state.count).fill(null)
    state.voteResult = null
    state.missionActions = Array(state.count).fill(null)
    beginSpeech(state)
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
  if (roles[actor] !== 'assassin') return '只有刺客可以指认梅林'
  if (!Number.isInteger(target) || target < 0 || target >= state.count || target === actor) return '请选择另一位玩家'
  state.assassinTarget = target
  state.assassinHit = roles[target] === 'merlin'
  state.winner = state.assassinHit ? 'evil' : 'good'
  state.endReason = state.assassinHit ? 'assassination' : 'good_survives'
  enterPhase(state, 'ended')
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
    roleConfig: roleConfigOf(state),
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
          yes: [...state.voteResult.yes],
          no: [...state.voteResult.no],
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
    proposalHistory: state.proposalHistory.map((item) => ({
      id: item.id,
      round: item.round,
      leader: item.leader,
      team: [...item.team],
      yesCount: item.yes.length,
      noCount: item.no.length,
      passed: item.passed,
      yes: [...item.yes],
      no: [...item.no],
    })),
    fullVoteTable: state.proposalHistory.map((item) => ({
      ...item,
      team: [...item.team],
      yes: [...item.yes],
      no: [...item.no],
    })),
    speechSeat: state.phase === 'speech' ? (state.speechOrder[state.speechIndex] ?? null) : null,
    speechPosition: state.phase === 'speech' ? state.speechIndex + 1 : 0,
    chatLog: state.chatLog.map((item) => ({ ...item })),
    phaseEndsAt: state.phaseEndsAt,
    assassinTarget: state.assassinTarget,
    assassinHit: state.assassinHit,
    winner: state.winner,
    endReason: state.endReason,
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

/**
 * 倒计时到点只提示房主暂停并加时，不再替任何玩家投票、组队或出任务牌。
 * 保留旧导出仅为避免历史调用方编译失败：不会改动任何状态。
 */
export function timeoutAdvance(_state: GameState, _roles: readonly RoleId[]): boolean {
  return false
}

export const PHASE_LABEL: Record<Phase, string> = {
  lobby: '等待入座',
  reveal: '身份确认',
  speech: '轮流发言',
  team: '团队建立',
  vote: '队伍投票',
  discussion: '投票讨论',
  mission: '任务执行',
  assassination: '刺杀阶段',
  ended: '本局结束',
}

export function phaseDescription(state: ClientState): string {
  if (state.phase === 'lobby') return '等待所有玩家入座'
  if (state.phase === 'reveal') return '每位玩家只在手机上查看自己的身份'
  if (state.phase === 'speech') {
    const seat = state.speechSeat
    return `第 ${state.speechPosition} / ${state.count} 位发言：${seat === null ? '—' : state.players[seat]?.name ?? '玩家'}`
  }
  if (state.phase === 'team') return `${state.players[state.leader]?.name ?? '队长'} 正在选择 ${Math.max(0, state.round)} 号任务的队伍`
  if (state.phase === 'vote') return `已投票 ${state.voteCount} / ${state.count}`
  if (state.phase === 'discussion') {
    const result = state.voteResult
    if (!result) return '投票结束，请先讨论'
    return `投票${result.passed ? '通过' : '未通过'}：赞成 ${result.yesCount} · 反对 ${result.noCount}，请先讨论`
  }
  if (state.phase === 'mission') return `任务队员已提交 ${state.missionSubmittedCount} / ${state.team.length}`
  if (state.phase === 'assassination') return '三次任务成功，刺客正在指认梅林'
  return state.winner === 'good' ? '好人阵营获胜' : '坏人阵营获胜'
}

export function makeRoomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const bytes = new Uint8Array(6)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (value) => letters[value % letters.length]).join('')
}

/** 旧版无邀请码入口的占位码；新牌桌使用 makeRoomCode() 生成自己的桌号。 */
export const LOBBY_ROOM_CODE = 'LOBBY'

export function hostPeerId(code: string): string {
  return `lbc-avalon-v1-${code.toLowerCase()}`
}

export function inviteLink(code: string): string {
  const base = window.location.href.split('#')[0]
  return `${base}#/avalon/join/${code}`
}
